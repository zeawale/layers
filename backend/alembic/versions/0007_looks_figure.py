"""Конструктор комплектов: «Мои комплекты» (looks, look_items), фигура в профиле, свой вариант комплекта дня

Revision ID: 0007
Revises: 0006
Create Date: 2026-12-14
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "0007"
down_revision = "0006"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("figure", postgresql.JSONB(astext_type=sa.Text()), nullable=True))
    op.add_column("outfits", sa.Column("custom", sa.Boolean(), server_default="false", nullable=False))
    op.create_table(
        "looks",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_looks_user_id", "looks", ["user_id"])
    op.create_table(
        "look_items",
        sa.Column("look_id", sa.Integer(), nullable=False),
        sa.Column("item_id", sa.Integer(), nullable=False),
        sa.Column("position", sa.SmallInteger(), nullable=False),
        sa.CheckConstraint("position >= 0", name="look_items_position_check"),
        sa.ForeignKeyConstraint(["item_id"], ["items.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["look_id"], ["looks.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("look_id", "item_id"),
    )
    op.create_index("look_items_item_id_idx", "look_items", ["item_id"])


def downgrade() -> None:
    op.drop_index("look_items_item_id_idx", table_name="look_items")
    op.drop_table("look_items")
    op.drop_index("ix_looks_user_id", table_name="looks")
    op.drop_table("looks")
    op.drop_column("outfits", "custom")
    op.drop_column("users", "figure")
