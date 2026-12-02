"""One demo bank card per customer (docs/CARD_SYSTEM.md).

Additive and reversible: creates customer_cards and gives every existing customer a card. Nothing else changes, so
downgrade (drop the table) restores 0017 exactly. Safe to re-run: the table and each customer's card are created only
when missing. The CVV is derived from the card id and expiry with CARD_CVV_SECRET at run time and is never stored, so
this migration needs no secret.
"""
import secrets

import sqlalchemy as sa
from alembic import op

revision = "0018_customer_cards"
down_revision = "0017_password_reset"
branch_labels = None
depends_on = None

PREFIX = "990001"  # not a card-network range (ISO/IEC 7812 major industry identifier 9): clearly a demo card
VALID_YEARS = 5


def _luhn_digit(body: str) -> str:
    total = 0
    for i, ch in enumerate(reversed(body)):
        d = int(ch)
        if i % 2 == 0:  # these positions are doubled once the check digit is appended
            d = d * 2 - 9 if d * 2 > 9 else d * 2
        total += d
    return str((10 - total % 10) % 10)


def _new_number() -> str:
    body = PREFIX + "".join(secrets.choice("0123456789") for _ in range(9))
    return body + _luhn_digit(body)


def upgrade():
    bind = op.get_bind()
    if not sa.inspect(bind).has_table("customer_cards"):
        op.create_table(
            "customer_cards",
            sa.Column("card_id", sa.Integer(), primary_key=True),
            sa.Column("customer_id", sa.Integer(), sa.ForeignKey("customers.customer_id", ondelete="CASCADE"),
                      nullable=False),
            sa.Column("card_number", sa.String(16), nullable=False),
            sa.Column("expiry_month", sa.SmallInteger(), nullable=False),
            sa.Column("expiry_year", sa.SmallInteger(), nullable=False),
            sa.Column("status", sa.String(10), nullable=False, server_default="Active"),
            sa.Column("issued_at", sa.DateTime(), nullable=False, server_default=sa.text("(now() AT TIME ZONE 'utc')")),
            sa.Column("frozen_at", sa.DateTime()),
            sa.Column("failed_cvv_count", sa.SmallInteger(), nullable=False, server_default="0"),
            sa.Column("failed_window_start", sa.DateTime()),
            sa.Column("locked_until", sa.DateTime()),
            sa.UniqueConstraint("customer_id", name="uq_customer_cards_customer"),
            sa.UniqueConstraint("card_number", name="uq_customer_cards_number"),
            sa.CheckConstraint("card_number ~ '^[0-9]{16}$'", name="ck_customer_cards_number"),
            sa.CheckConstraint("expiry_month BETWEEN 1 AND 12", name="ck_customer_cards_expiry_month"),
            sa.CheckConstraint("expiry_year BETWEEN 2020 AND 2100", name="ck_customer_cards_expiry_year"),
            sa.CheckConstraint("status IN ('Active','Frozen')", name="ck_customer_cards_status"),
            sa.CheckConstraint("failed_cvv_count >= 0", name="ck_customer_cards_failed_count"),
        )

    # Backfill: every customer without a card gets one. Expiry = issue month + 5 years (database clock, UTC).
    missing = bind.execute(sa.text(
        "SELECT c.customer_id FROM customers c LEFT JOIN customer_cards k USING (customer_id) "
        "WHERE k.card_id IS NULL ORDER BY c.customer_id")).scalars().all()
    insert = sa.text(
        "INSERT INTO customer_cards (customer_id, card_number, expiry_month, expiry_year) "
        "VALUES (:customer_id, :number, "
        "EXTRACT(MONTH FROM now() AT TIME ZONE 'utc')::smallint, "
        "(EXTRACT(YEAR FROM now() AT TIME ZONE 'utc') + :years)::smallint) "
        "ON CONFLICT DO NOTHING RETURNING card_id")
    for customer_id in missing:
        for _ in range(10):  # a number clash (or a card created meanwhile) inserts nothing: try a new number
            if bind.execute(insert, dict(customer_id=customer_id, number=_new_number(), years=VALID_YEARS)).first():
                break
            if bind.execute(sa.text("SELECT 1 FROM customer_cards WHERE customer_id = :c"),
                            dict(c=customer_id)).first():
                break
        else:
            raise RuntimeError(f"Could not issue a unique card number for customer {customer_id}")


def downgrade():
    op.drop_table("customer_cards")
