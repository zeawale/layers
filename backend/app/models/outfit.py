from datetime import date, datetime

from sqlalchemy import (
    ARRAY,
    Boolean,
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    SmallInteger,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.item import Item
from app.models.outfit_item import OutfitItem
from app.models.weather_record import WeatherRecord


class Outfit(Base):
    __tablename__ = "outfits"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    date: Mapped[date] = mapped_column(Date)
    variant: Mapped[int] = mapped_column(SmallInteger)
    selected: Mapped[bool] = mapped_column(
        Boolean, server_default="false"
    )
    weather_record_id: Mapped[int] = mapped_column(
        ForeignKey("weather_records.id")
    )
    explanation: Mapped[str] = mapped_column(Text)
    missing: Mapped[list[str]] = mapped_column(
        ARRAY(Text), default=list, server_default=text("'{}'")
    )
    rating: Mapped[str | None] = mapped_column(Text)
    worn: Mapped[bool] = mapped_column(
        Boolean, server_default="false"
    )
    # Собран в конструкторе (POST /outfit/today/custom), а не движком: в лимит вариантов не входит
    custom: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    # Образ фигуры, с которым комплект собрали в конструкторе; None — показывать с фигурой из профиля
    figure: Mapped[dict | None] = mapped_column(JSONB)
    feedback_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True)
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    weather: Mapped[WeatherRecord] = relationship(lazy="selectin")
    # Удалённые вещи уходят из outfit_items каскадом в базе (db-schema.md)
    items: Mapped[list[Item]] = relationship(secondary="outfit_items", lazy="selectin", passive_deletes=True)
    # Те же строки outfit_items со слоем и положением вещи (API.md, Outfit, layers и shifts). Только для чтения:
    # состав комплекта меняем через items
    layers: Mapped[list[OutfitItem]] = relationship(order_by=OutfitItem.position, lazy="selectin", viewonly=True)

    __table_args__ = (
        UniqueConstraint(
            "user_id",
            "date",
            "variant",
            name="outfits_user_id_date_variant_key",
        ),
        CheckConstraint(
            "variant >= 1",
            name="outfits_variant_check",
        ),
        CheckConstraint(
            "rating IN ('like', 'dislike')",
            name="outfits_rating_check",
        ),
        Index(
            "outfits_one_selected_per_day",
            "user_id",
            "date",
            unique=True,
            postgresql_where=selected.is_(True),
        ),
    )
