from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Photo(Base):
    __tablename__ = "photos"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    # Путь относительно папки media: photos/<случайное имя>.jpg
    path: Mapped[str] = mapped_column(Text)
    # Вещь без фона, PNG рядом с фото; None — ещё не вырезали, не вышло или фото профиля
    cutout_path: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )

    @property
    def url(self) -> str:
        return f"/media/{self.path}"

    @property
    def cutout_url(self) -> str | None:
        return f"/media/{self.cutout_path}" if self.cutout_path else None

    @property
    def files(self) -> list[str]:
        return [path for path in (self.path, self.cutout_path) if path]
