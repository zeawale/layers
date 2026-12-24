"""Сторона половинки вещи: look_items.half и outfit_items.half — left, right, whole вместо true и false

Revision ID: 0011
Revises: 0010
Create Date: 2026-12-24
"""

from alembic import op
import sqlalchemy as sa


revision = "0011"
down_revision = "0010"
branch_labels = None
depends_on = None

TABLES = ("look_items", "outfit_items")


def upgrade() -> None:
    for table in TABLES:
        op.alter_column(
            table,
            "half",
            type_=sa.Text(),
            postgresql_using="CASE half WHEN true THEN 'left' WHEN false THEN 'whole' END",
        )
        op.create_check_constraint(f"{table}_half_check", table, "half IN ('left', 'right', 'whole')")


def downgrade() -> None:
    # Правой половины в старой схеме нет: она становится левой
    for table in TABLES:
        op.drop_constraint(f"{table}_half_check", table, type_="check")
        op.alter_column(table, "half", type_=sa.Boolean(), postgresql_using="half IN ('left', 'right')")
