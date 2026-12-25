from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Item, Look, LookItem, User
from app.schemas.look import LookIn, LookOut, LooksOut, LookUpdate, Shift

router = APIRouter(prefix="/looks", tags=["looks"])

# Больше не нужно ни одному гардеробу, а список без пагинации остаётся лёгким (API.md, «Мои комплекты»)
LOOKS_MAX = 100


@router.get("")
def list_looks(user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> LooksOut:
    looks = db.scalars(
        select(Look).where(Look.user_id == user.id).order_by(Look.updated_at.desc(), Look.id.desc())
    ).all()
    return LooksOut(looks=[LookOut.from_look(look) for look in looks], total=len(looks))


@router.post("", status_code=status.HTTP_201_CREATED)
def create_look(body: LookIn, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> LookOut:
    # По очереди: два сохранения подряд не проскочат мимо лимита
    db.execute(select(User.id).where(User.id == user.id).with_for_update())
    count = db.scalar(select(func.count()).select_from(Look).where(Look.user_id == user.id))
    if count >= LOOKS_MAX:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=f"Сохранено {LOOKS_MAX} комплектов — удали ненужные"
        )
    look = Look(
        user_id=user.id,
        name=body.name,
        figure=body.figure.model_dump() if body.figure else None,
        layers=layers(db, user, body.item_ids, body.shifts),
    )
    db.add(look)
    db.commit()
    db.refresh(look)
    return LookOut.from_look(look)


@router.get("/{look_id}")
def get_look(look_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> LookOut:
    return LookOut.from_look(get_own_look(db, user, look_id))


@router.patch("/{look_id}")
def update_look(
    look_id: int,
    body: LookUpdate,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LookOut:
    look = get_own_look(db, user, look_id)
    sent = body.model_fields_set
    if "name" in sent:
        look.name = body.name
    if "figure" in sent:
        look.figure = body.figure.model_dump() if body.figure else None
    if "item_ids" in sent:
        look.layers = []
        # Старые строки удаляем до вставки новых: та же вещь в новом слое — тот же первичный ключ
        db.flush()
        look.layers = layers(db, user, body.item_ids, body.shifts or [])
    # Вещи лежат не в строке looks — onupdate их правку не заметит, а по updated_at сортируется список
    look.updated_at = func.now()
    db.commit()
    db.refresh(look)
    return LookOut.from_look(look)


@router.delete("/{look_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_look(look_id: int, user: User = Depends(get_current_user), db: Session = Depends(get_db)) -> Response:
    db.delete(get_own_look(db, user, look_id))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


def own_items(db: Session, user: User, item_ids: list[int]) -> dict[int, Item]:
    """Вещи по id одним запросом. Чужую и несуществующую не различаем — 404 (API.md)."""
    items = {item.id: item for item in db.scalars(select(Item).where(Item.id.in_(item_ids), Item.user_id == user.id))}
    if len(items) != len(item_ids):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Вещь не найдена")
    return items


def placement(item_ids: list[int], shifts: list[Shift]) -> dict[int, dict]:
    """Слой и положение каждой вещи — поля look_items и outfit_items. item_ids — снизу вверх."""
    placed = {shift.item_id: shift for shift in shifts}
    fields = {}
    for position, item_id in enumerate(item_ids):
        shift = placed.get(item_id) or Shift(item_id=item_id)
        fields[item_id] = {
            "position": position,
            "dx": shift.dx,
            "dy": shift.dy,
            "scale": shift.scale,
            "rotate": shift.rotate,
            "half": shift.half,
        }
    return fields


def layers(db: Session, user: User, item_ids: list[int], shifts: list[Shift]) -> list[LookItem]:
    items = own_items(db, user, item_ids)
    return [LookItem(item=items[item_id], **fields) for item_id, fields in placement(item_ids, shifts).items()]


def get_own_look(db: Session, user: User, look_id: int) -> Look:
    look = db.get(Look, look_id)
    if look is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Комплект не найден")
    if look.user_id != user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Это чужой комплект")
    return look
