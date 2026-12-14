"""Несколько стилей в профиле: users.styles — список вместо одного users.style

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-14
"""

from alembic import op
import sqlalchemy as sa


revision = "0005"
down_revision = "0004"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users", sa.Column("styles", sa.ARRAY(sa.Text()), server_default=sa.text("'{}'"), nullable=False)
    )
    # Выбранный стиль переносим в список из одного элемента
    op.execute("UPDATE users SET styles = ARRAY[style] WHERE style IS NOT NULL")
    op.drop_column("users", "style")


def downgrade() -> None:
    op.add_column("users", sa.Column("style", sa.Text(), nullable=True))
    # В одно поле помещается только первый из выбранных стилей
    op.execute("UPDATE users SET style = styles[1]")
    op.drop_column("users", "styles")
