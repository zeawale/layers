"""Несколько стилей у вещи (items.styles вместо items.style) и вещь без фона (photos.cutout_path)

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-14
"""

from alembic import op
import sqlalchemy as sa


revision = "0006"
down_revision = "0005"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "items", sa.Column("styles", sa.ARRAY(sa.Text()), server_default=sa.text("'{}'"), nullable=False)
    )
    # Стиль вещи переносим в список из одного элемента
    op.execute("UPDATE items SET styles = ARRAY[style] WHERE style IS NOT NULL")
    op.drop_column("items", "style")
    op.add_column("photos", sa.Column("cutout_path", sa.Text(), nullable=True))


def downgrade() -> None:
    # Файлы вырезанных вещей остаются на диске: без колонки их никто не покажет
    op.drop_column("photos", "cutout_path")
    op.add_column("items", sa.Column("style", sa.Text(), nullable=True))
    # В одно поле помещается только первый стиль
    op.execute("UPDATE items SET style = styles[1]")
    op.drop_column("items", "styles")
