from typing import Annotated

from pydantic import AfterValidator, BaseModel, Field, model_validator

from app.models import Look
from app.schemas.item import ItemOut
from app.schemas.user import Name, UtcDatetime

# Сколько вещей в своём комплекте: больше на фигуре всё равно не разобрать (API.md, «Мои комплекты»)
LOOK_ITEMS_MAX = 12


def _no_repeats(ids: list[int]) -> list[int]:
    if len(set(ids)) != len(ids):
        raise ValueError("Одна вещь в комплекте один раз")
    return ids


# Вещи своего комплекта: в «Моих комплектах» — снизу вверх по слоям, в POST /outfit/today/custom порядок не важен
ItemIds = Annotated[list[int], Field(min_length=1, max_length=LOOK_ITEMS_MAX), AfterValidator(_no_repeats)]


# Сдвиг вещи пальцем: доля ширины (dx) и высоты (dy) фигуры, плюс — вправо и вниз (API.md, Look)
Offset = Annotated[float, Field(ge=-0.5, le=0.5)]


class Shift(BaseModel):
    item_id: int
    dx: Offset
    dy: Offset


def check_shifts(item_ids: list[int], shifts: list[Shift]) -> None:
    ids = [shift.item_id for shift in shifts]
    if len(set(ids)) != len(ids):
        raise ValueError("Сдвиг вещи указывается один раз")
    if not set(ids) <= set(item_ids):
        raise ValueError("В shifts вещь не из item_ids")


class LookIn(BaseModel):
    name: Name = None
    item_ids: ItemIds
    shifts: list[Shift] = []

    @model_validator(mode="after")
    def check_shifts(self) -> "LookIn":
        check_shifts(self.item_ids, self.shifts)
        return self


class LookUpdate(BaseModel):
    """Тело PATCH /looks/{id}: меняем только присланное; name: null убирает название."""

    name: Name = None
    item_ids: ItemIds | None = None
    shifts: list[Shift] | None = None

    @model_validator(mode="after")
    def check_items_not_cleared(self) -> "LookUpdate":
        sent = self.model_fields_set
        if "item_ids" in sent and self.item_ids is None:
            raise ValueError("item_ids не может быть null: в комплекте нужна хотя бы одна вещь")
        # Сдвиги привязаны к списку вещей: отдельно от него разъедутся
        if "shifts" in sent and "item_ids" not in sent:
            raise ValueError("shifts присылаем вместе с item_ids")
        if self.item_ids is not None:
            check_shifts(self.item_ids, self.shifts or [])
        return self


class LookOut(BaseModel):
    id: int
    name: str | None
    items: list[ItemOut]
    shifts: list[Shift]
    created_at: UtcDatetime
    updated_at: UtcDatetime

    @classmethod
    def from_look(cls, look: Look) -> "LookOut":
        return cls(
            id=look.id,
            name=look.name,
            items=[ItemOut.from_item(item) for item in look.items],
            shifts=[
                Shift(item_id=layer.item_id, dx=round(layer.dx, 4), dy=round(layer.dy, 4))
                for layer in look.layers
                if layer.dx or layer.dy
            ],
            created_at=look.created_at,
            updated_at=look.updated_at,
        )


class LooksOut(BaseModel):
    looks: list[LookOut]
    total: int


class CustomOutfitIn(BaseModel):
    item_ids: ItemIds
