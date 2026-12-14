"""Масштаб, поворот и половинка вещи в «Моих комплектах»: look_items.scale, rotate, half

Revision ID: 0009
Revises: 0008
Create Date: 2026-12-14
"""

from alembic import op
import sqlalchemy as sa


revision = "0009"
down_revision = "0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("look_items", sa.Column("scale", sa.REAL(), server_default="1", nullable=False))
    op.add_column("look_items", sa.Column("rotate", sa.REAL(), server_default="0", nullable=False))
    op.add_column("look_items", sa.Column("half", sa.Boolean(), nullable=True))
    op.create_check_constraint(
        "look_items_transform_check", "look_items", "scale BETWEEN 0.5 AND 2 AND rotate BETWEEN -180 AND 180"
    )


def downgrade() -> None:
    op.drop_constraint("look_items_transform_check", "look_items", type_="check")
    op.drop_column("look_items", "half")
    op.drop_column("look_items", "rotate")
    op.drop_column("look_items", "scale")
