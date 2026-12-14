"""Сдвиг вещи пальцем в «Моих комплектах»: look_items.dx, dy

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-14
"""

from alembic import op
import sqlalchemy as sa


revision = "0008"
down_revision = "0007"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("look_items", sa.Column("dx", sa.REAL(), server_default="0", nullable=False))
    op.add_column("look_items", sa.Column("dy", sa.REAL(), server_default="0", nullable=False))
    op.create_check_constraint(
        "look_items_shift_check", "look_items", "dx BETWEEN -0.5 AND 0.5 AND dy BETWEEN -0.5 AND 0.5"
    )


def downgrade() -> None:
    op.drop_constraint("look_items_shift_check", "look_items", type_="check")
    op.drop_column("look_items", "dy")
    op.drop_column("look_items", "dx")
