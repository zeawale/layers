from sqlalchemy import REAL, CheckConstraint, ForeignKey, Index, SmallInteger, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class OutfitItem(Base):
    __tablename__ = "outfit_items"

    outfit_id: Mapped[int] = mapped_column(
        ForeignKey("outfits.id", ondelete="CASCADE"),
        primary_key=True,
    )
    item_id: Mapped[int] = mapped_column(
        ForeignKey("items.id", ondelete="CASCADE"),
        primary_key=True,
    )
    # Слой и положение вещи на фигуре, как у look_items: их пишет POST /outfit/today/custom.
    # position: None — своего порядка нет, вещи лежат как обычно (вариант движка)
    position: Mapped[int | None] = mapped_column(SmallInteger)
    dx: Mapped[float] = mapped_column(REAL, server_default="0")
    dy: Mapped[float] = mapped_column(REAL, server_default="0")
    scale: Mapped[float] = mapped_column(REAL, server_default="1")
    rotate: Mapped[float] = mapped_column(REAL, server_default="0")
    half: Mapped[str | None] = mapped_column(Text)

    __table_args__ = (
        CheckConstraint("position >= 0", name="outfit_items_position_check"),
        CheckConstraint("dx BETWEEN -0.5 AND 0.5 AND dy BETWEEN -0.5 AND 0.5", name="outfit_items_shift_check"),
        CheckConstraint("scale BETWEEN 0.5 AND 2 AND rotate BETWEEN -180 AND 180", name="outfit_items_transform_check"),
        CheckConstraint("half IN ('left', 'right', 'whole')", name="outfit_items_half_check"),
        # Первичный ключ начинается с outfit_id, по item_id он не помогает:
        # нужен для истории носки и для каскада при удалении вещи
        Index("outfit_items_item_id_idx", "item_id"),
    )
