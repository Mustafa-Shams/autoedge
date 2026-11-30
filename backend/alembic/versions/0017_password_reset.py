"""F1: customer password reset links, customer session versions and masked outbox rows."""
from alembic import op
import sqlalchemy as sa

revision = "0017_password_reset"
down_revision = "0016_enquiry_category"
branch_labels = None
depends_on = None


def _has_table(name):
    return sa.inspect(op.get_bind()).has_table(name)


def _has_column(table, column):
    return column in {c["name"] for c in sa.inspect(op.get_bind()).get_columns(table)}


def upgrade():
    # Customer tokens carry this number; raising it signs every existing session out.
    if not _has_column("customer_accounts", "auth_version"):
        op.add_column("customer_accounts", sa.Column("auth_version", sa.Integer(), nullable=False, server_default="0"))
    # Emails that carried a one-time link: the body is never stored and the staff Email log masks them.
    if not _has_column("email_outbox", "is_sensitive"):
        op.add_column("email_outbox", sa.Column("is_sensitive", sa.Boolean(), nullable=False, server_default=sa.false()))
    if not _has_table("password_reset_tokens"):
        op.create_table(
            "password_reset_tokens",
            sa.Column("token_id", sa.Integer(), primary_key=True),
            sa.Column("customer_account_id", sa.Integer(),
                      sa.ForeignKey("customer_accounts.account_id", ondelete="CASCADE"), nullable=False),
            sa.Column("token_hash", sa.String(64), nullable=False),
            sa.Column("purpose", sa.String(10), nullable=False, server_default="reset"),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("(now() AT TIME ZONE 'utc')")),
            sa.Column("expires_at", sa.DateTime(), nullable=False),
            sa.Column("used_at", sa.DateTime()),
            sa.Column("revoked_at", sa.DateTime()),
            sa.Column("requested_by_user_id", sa.Integer(), sa.ForeignKey("users.user_id", ondelete="SET NULL")),
            sa.Column("request_ip", sa.String(45)),
            sa.UniqueConstraint("token_hash", name="uq_prt_token_hash"),
            sa.CheckConstraint("expires_at > created_at", name="ck_prt_expiry"),
            sa.CheckConstraint("purpose IN ('reset', 'setup')", name="ck_prt_purpose"),
        )
        # Lookups: by hash (the unique constraint's index), recent requests per account, recent requests per IP.
        op.create_index("idx_prt_account_created", "password_reset_tokens", ["customer_account_id", "created_at"])
        op.create_index("idx_prt_ip_created", "password_reset_tokens", ["request_ip", "created_at"])


def downgrade():
    # The token rows are the reset audit trail: refuse to throw them away.
    if _has_table("password_reset_tokens"):
        if op.get_bind().scalar(sa.text("SELECT EXISTS (SELECT FROM password_reset_tokens)")):
            raise RuntimeError("Downgrade would discard the password reset audit trail (password_reset_tokens has rows)")
        op.drop_table("password_reset_tokens")
    if _has_column("email_outbox", "is_sensitive"):
        op.drop_column("email_outbox", "is_sensitive")
    if _has_column("customer_accounts", "auth_version"):
        op.drop_column("customer_accounts", "auth_version")
