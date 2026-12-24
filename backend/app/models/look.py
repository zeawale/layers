from datetime import datetime

from sqlalchemy import REAL, CheckConstraint, DateTime, ForeignKey, Index, SmallInteger, Text, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.item import Item


class LookItem(Base):
    """Вещь «моего комплекта» и её слой: 0 — самый нижний (db-schema.md, look_items)."""

    __tablename__ = "look_items"

    look_id: Mapped[int] = mapped_column(ForeignKey("looks.id", ondelete="CASCADE"), primary_key=True)
    item_id: Mapped[int] = mapped_column(ForeignKey("items.id", ondelete="CASCADE"), primary_key=True)
    position: Mapped[int] = mapped_column(SmallInteger)
    # Сдвиг пальцем в конструкторе: доля ширины и высоты фигуры (API.md, Look, shifts)
    dx: Mapped[float] = mapped_column(REAL, server_default="0")
    dy: Mapped[float] = mapped_column(REAL, server_default="0")
    # Масштаб и поворот пальцами; half — левая половина вещи, правая или вещь целиком, None — как решит фигура
    scale: Mapped[float] = mapped_column(REAL, server_default="1")
    rotate: Mapped[float] = mapped_column(REAL, server_default="0")
    half: Mapped[str | None] = mapped_column(Text)

    item: Mapped[Item] = relationship(lazy="selectin")

    __table_args__ = (
        CheckConstraint("position >= 0", name="look_items_position_check"),
        CheckConstraint("dx BETWEEN -0.5 AND 0.5 AND dy BETWEEN -0.5 AND 0.5", name="look_items_shift_check"),
        CheckConstraint("scale BETWEEN 0.5 AND 2 AND rotate BETWEEN -180 AND 180", name="look_items_transform_check"),
        CheckConstraint("half IN ('left', 'right', 'whole')", name="look_items_half_check"),
        # Для каскада при удалении вещи, как у outfit_items
        Index("look_items_item_id_idx", "item_id"),
    )


class Look(Base):
    """Комплект, собранный в конструкторе (API.md, «Мои комплекты»)."""

    __tablename__ = "looks"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    name: Mapped[str | None] = mapped_column(Text)
    # Образ фигуры комплекта, снимок на момент сохранения; None — показывать с фигурой из профиля (API.md, Look)
    figure: Mapped[dict | None] = mapped_column(JSONB)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # Удалённые вещи уходят из look_items каскадом в базе
    layers: Mapped[list[LookItem]] = relationship(
        order_by=LookItem.position, lazy="selectin", cascade="all, delete-orphan", passive_deletes=True
    )

    @property
    def items(self) -> list[Item]:
        return [layer.item for layer in self.layers]
