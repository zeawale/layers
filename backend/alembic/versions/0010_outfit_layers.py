"""Слой и положение вещи в комплекте дня: outfit_items.position, dx, dy, scale, rotate, half

Revision ID: 0010
Revises: 0009
Create Date: 2026-12-23
"""

from alembic import op
import sqlalchemy as sa


revision = "0010"
down_revision = "0009"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("outfit_items", sa.Column("position", sa.SmallInteger(), nullable=True))
    op.add_column("outfit_items", sa.Column("dx", sa.REAL(), server_default="0", nullable=False))
    op.add_column("outfit_items", sa.Column("dy", sa.REAL(), server_default="0", nullable=False))
    op.add_column("outfit_items", sa.Column("scale", sa.REAL(), server_default="1", nullable=False))
    op.add_column("outfit_items", sa.Column("rotate", sa.REAL(), server_default="0", nullable=False))
    op.add_column("outfit_items", sa.Column("half", sa.Boolean(), nullable=True))
    op.create_check_constraint("outfit_items_position_check", "outfit_items", "position >= 0")
    op.create_check_constraint(
        "outfit_items_shift_check", "outfit_items", "dx BETWEEN -0.5 AND 0.5 AND dy BETWEEN -0.5 AND 0.5"
    )
    op.create_check_constraint(
        "outfit_items_transform_check", "outfit_items", "scale BETWEEN 0.5 AND 2 AND rotate BETWEEN -180 AND 180"
    )


def downgrade() -> None:
    op.drop_constraint("outfit_items_transform_check", "outfit_items", type_="check")
    op.drop_constraint("outfit_items_shift_check", "outfit_items", type_="check")
    op.drop_constraint("outfit_items_position_check", "outfit_items", type_="check")
    op.drop_column("outfit_items", "half")
    op.drop_column("outfit_items", "rotate")
    op.drop_column("outfit_items", "scale")
    op.drop_column("outfit_items", "dy")
    op.drop_column("outfit_items", "dx")
    op.drop_column("outfit_items", "position")
