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


class LookIn(BaseModel):
    name: Name = None
    item_ids: ItemIds


class LookUpdate(BaseModel):
    """Тело PATCH /looks/{id}: меняем только присланное; name: null убирает название."""

    name: Name = None
    item_ids: ItemIds | None = None

    @model_validator(mode="after")
    def check_items_not_cleared(self) -> "LookUpdate":
        if "item_ids" in self.model_fields_set and self.item_ids is None:
            raise ValueError("item_ids не может быть null: в комплекте нужна хотя бы одна вещь")
        return self


class LookOut(BaseModel):
    id: int
    name: str | None
    items: list[ItemOut]
    created_at: UtcDatetime
    updated_at: UtcDatetime

    @classmethod
    def from_look(cls, look: Look) -> "LookOut":
        return cls(
            id=look.id,
            name=look.name,
            items=[ItemOut.from_item(item) for item in look.items],
            created_at=look.created_at,
            updated_at=look.updated_at,
        )


class LooksOut(BaseModel):
    looks: list[LookOut]
    total: int


class CustomOutfitIn(BaseModel):
    item_ids: ItemIds
