from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, Field, model_validator

from app.models import Look
from app.schemas.item import ItemOut
from app.schemas.user import Figure, Name, UtcDatetime

# Сколько вещей в своём комплекте: больше на фигуре всё равно не разобрать (API.md, «Мои комплекты»)
LOOK_ITEMS_MAX = 12


def _no_repeats(ids: list[int]) -> list[int]:
    if len(set(ids)) != len(ids):
        raise ValueError("Одна вещь в комплекте один раз")
    return ids


# Вещи своего комплекта — снизу вверх по слоям: и в «Моих комплектах», и в POST /outfit/today/custom
ItemIds = Annotated[list[int], Field(min_length=1, max_length=LOOK_ITEMS_MAX), AfterValidator(_no_repeats)]


# Как вещь лежит на фигуре (API.md, Look, shifts): сдвиг — доля ширины (dx) и высоты (dy) фигуры,
# плюс — вправо и вниз; масштаб и поворот пальцами; half — левая половина вещи, правая или вещь целиком,
# None — как решит фигура
Offset = Annotated[float, Field(ge=-0.5, le=0.5)]
Scale = Annotated[float, Field(ge=0.5, le=2)]
Rotate = Annotated[float, Field(ge=-180, le=180)]
Half = Literal["left", "right", "whole"]


class Shift(BaseModel):
    item_id: int
    dx: Offset = 0
    dy: Offset = 0
    scale: Scale = 1
    rotate: Rotate = 0
    half: Half | None = None

    @classmethod
    def from_layer(cls, layer) -> "Shift":
        return cls(
            item_id=layer.item_id,
            dx=round(layer.dx, 4),
            dy=round(layer.dy, 4),
            scale=round(layer.scale, 4),
            rotate=round(layer.rotate, 2),
            half=layer.half,
        )

    @property
    def changed(self) -> bool:
        return bool(self.dx or self.dy or self.scale != 1 or self.rotate or self.half is not None)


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
    figure: Figure | None = None

    @model_validator(mode="after")
    def check_shifts(self) -> "LookIn":
        check_shifts(self.item_ids, self.shifts)
        return self


class LookUpdate(BaseModel):
    """Тело PATCH /looks/{id}: меняем только присланное; name: null убирает название, figure: null — образ."""

    name: Name = None
    item_ids: ItemIds | None = None
    shifts: list[Shift] | None = None
    figure: Figure | None = None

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
    figure: Figure | None
    created_at: UtcDatetime
    updated_at: UtcDatetime

    @classmethod
    def from_look(cls, look: Look) -> "LookOut":
        return cls(
            id=look.id,
            name=look.name,
            items=[ItemOut.from_item(item) for item in look.items],
            shifts=[shift for shift in map(Shift.from_layer, look.layers) if shift.changed],
            figure=Figure.model_construct(**look.figure) if look.figure else None,
            created_at=look.created_at,
            updated_at=look.updated_at,
        )


class LooksOut(BaseModel):
    looks: list[LookOut]
    total: int


class CustomOutfitIn(BaseModel):
    """Тело POST /outfit/today/custom: вещи в порядке слоёв, их положение и образ фигуры, как у POST /looks."""

    item_ids: ItemIds
    shifts: list[Shift] = []
    figure: Figure | None = None

    @model_validator(mode="after")
    def check_shifts(self) -> "CustomOutfitIn":
        check_shifts(self.item_ids, self.shifts)
        return self
