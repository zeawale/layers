from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, SmallInteger, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.item import Item


class LookItem(Base):
    """Вещь «моего комплекта» и её слой: 0 — самый нижний (db-schema.md, look_items)."""

    __tablename__ = "look_items"

    look_id: Mapped[int] = mapped_column(ForeignKey("looks.id", ondelete="CASCADE"), primary_key=True)
    item_id: Mapped[int] = mapped_column(ForeignKey("items.id", ondelete="CASCADE"), primary_key=True)
    position: Mapped[int] = mapped_column(SmallInteger)

    item: Mapped[Item] = relationship(lazy="selectin")

    __table_args__ = (
        CheckConstraint("position >= 0", name="look_items_position_check"),
        # Для каскада при удалении вещи, как у outfit_items
        Index("look_items_item_id_idx", "item_id"),
    )


class Look(Base):
    """Комплект, собранный в конструкторе (API.md, «Мои комплекты»)."""

    __tablename__ = "looks"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    name: Mapped[str | None] = mapped_column(Text)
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
