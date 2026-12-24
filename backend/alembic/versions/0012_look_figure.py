"""Образ фигуры у «моего комплекта» и комплекта дня: looks.figure, outfits.figure

Revision ID: 0012
Revises: 0011
Create Date: 2026-12-24
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


revision = "0012"
down_revision = "0011"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("looks", sa.Column("figure", postgresql.JSONB(astext_type=sa.Text()), nullable=True))
    op.add_column("outfits", sa.Column("figure", postgresql.JSONB(astext_type=sa.Text()), nullable=True))


def downgrade() -> None:
    op.drop_column("outfits", "figure")
    op.drop_column("looks", "figure")
