"""VIN rules (docs/VIN_RULES.md): column lengths to 17, a VIN on the customer's trade-in request, and format checks.

Additive and reversible, one transaction. Existing values are NEVER rewritten:
- Guard first: stops (nothing changed) if any existing VIN is longer than 17 characters, or if the same VIN (normalised:
  trim, no spaces or dashes, upper case) appears twice WITHIN one table. The expected cross-table duplicates (a sold
  unit and the buyer's garage car share a VIN) are fine and do not stop it.
- vehicles.vin_number and customer_vehicles.vin_number: VARCHAR(30) -> VARCHAR(17).
- trade_in_requests.vin VARCHAR(17) (new; older requests stay NULL), indexed for the staff duplicate check.
- CHECK (NULL, '' or ^[A-HJ-NPR-Z0-9]{17}$) NOT VALID on those three and on trade_acquisitions.vin: old rows are not
  checked; new and changed rows must follow the rule (inventory_units already has its own check).
Owner: run only after the read-only queries in docs/VIN_RULES.md show 0 invalid VINs on Neon (done, December 2).
"""
import sqlalchemy as sa
from alembic import op

revision = "0019_vin_rules"
down_revision = "0018_customer_cards"
branch_labels = None
depends_on = None

PATTERN = "^[A-HJ-NPR-Z0-9]{17}$"
CHECKS = {  # table: (column, constraint name)
    "vehicles": ("vin_number", "ck_vehicles_vin"),
    "customer_vehicles": ("vin_number", "ck_customer_vehicles_vin"),
    "trade_in_requests": ("vin", "ck_trade_in_requests_vin"),
    "trade_acquisitions": ("vin", "ck_trade_acquisitions_vin"),
}
NORM = "upper(regexp_replace(coalesce({c}, ''), '[[:space:]-]', '', 'g'))"
# Duplicates WITHIN one table (the same rows the app treats as one car each).
WITHIN = {
    "vehicles": ("vin_number", "TRUE"),
    "inventory_units": ("vin", "superseded_by_trade IS NULL"),
    "trade_acquisitions": ("vin", "returned_at IS NULL AND listing_id IS NULL"),
    "customer_vehicles": ("vin_number", "TRUE"),
}


def _has_column(bind, table, column):
    return column in {c["name"] for c in sa.inspect(bind).get_columns(table)}


def _has_constraint(bind, name):
    return bind.execute(sa.text("SELECT 1 FROM pg_constraint WHERE conname = :n"), {"n": name}).first() is not None


def _guard(bind):
    problems = []
    for table, column in (("vehicles", "vin_number"), ("customer_vehicles", "vin_number")):
        too_long = bind.execute(sa.text(f"SELECT count(*) FROM {table} WHERE length({column}) > 17")).scalar()
        if too_long:
            problems.append(f"{table}.{column}: {too_long} value(s) longer than 17 characters")
    for table, (column, where) in WITHIN.items():
        norm = NORM.format(c=column)
        dupes = bind.execute(sa.text(
            f"SELECT count(*) FROM (SELECT {norm} FROM {table} WHERE {where} AND {norm} <> '' "
            f"GROUP BY {norm} HAVING count(*) > 1) d")).scalar()
        if dupes:
            problems.append(f"{table}.{column}: {dupes} VIN(s) appear more than once")
    if problems:
        raise RuntimeError("VIN rules migration stopped, nothing was changed: " + "; ".join(problems)
                           + ". Run the read-only queries in docs/VIN_RULES.md and clean these rows first.")


def upgrade():
    bind = op.get_bind()
    _guard(bind)
    op.alter_column("vehicles", "vin_number", type_=sa.String(17), existing_type=sa.String(30), existing_nullable=True)
    op.alter_column("customer_vehicles", "vin_number", type_=sa.String(17), existing_type=sa.String(30),
                    existing_nullable=True)
    if not _has_column(bind, "trade_in_requests", "vin"):
        op.add_column("trade_in_requests", sa.Column("vin", sa.String(17), nullable=True))
        op.create_index("ix_trade_in_requests_vin", "trade_in_requests", ["vin"])
    for table, (column, name) in CHECKS.items():
        if not _has_constraint(bind, name):
            op.execute(f"ALTER TABLE {table} ADD CONSTRAINT {name} CHECK "
                       f"({column} IS NULL OR {column} = '' OR {column} ~ '{PATTERN}') NOT VALID")


def downgrade():
    bind = op.get_bind()
    for table, (_, name) in CHECKS.items():
        op.execute(f"ALTER TABLE {table} DROP CONSTRAINT IF EXISTS {name}")
    if _has_column(bind, "trade_in_requests", "vin"):
        op.drop_index("ix_trade_in_requests_vin", table_name="trade_in_requests")
        op.drop_column("trade_in_requests", "vin")
    op.alter_column("customer_vehicles", "vin_number", type_=sa.String(30), existing_type=sa.String(17),
                    existing_nullable=True)
    op.alter_column("vehicles", "vin_number", type_=sa.String(30), existing_type=sa.String(17), existing_nullable=True)
