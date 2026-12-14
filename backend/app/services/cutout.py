"""Вещь без фона: PNG с прозрачным фоном, обрезанный по краям вещи (API.md, Photo).

Фронт кладёт её целиком на белую плитку, а конструктор — на силуэт. Вырезает
та же u2net, что убирает фон при распознавании цвета: BiRefNet вырезает чище,
но на одно фото берёт около 7 ГБ памяти и в Docker не помещается (HANDBOOK, 8).
"""

import io
import logging
import secrets
from collections.abc import Callable
from pathlib import PurePosixPath

import numpy as np
from PIL import Image, UnidentifiedImageError
from sqlalchemy import update

from app.database import SessionLocal
from app.models import Photo
from app.services import recognition
from app.services.photos import MEDIA_DIR

logger = logging.getLogger(__name__)

# Пиксели прозрачнее этого — фон
ALPHA_EDGE = 128
# Тоньше этой доли кадра — крючок и проволока вешалки, бирка на нитке: срезаем.
# Цена — тонкие бретели тоже пропадают
THIN_PART = 0.012
# Поле вокруг вещи, доля от большей стороны: край вещи не упирается в край плитки
PADDING = 0.03
# Меньше этой доли кадра — модель не нашла вещь, оставляем обычное фото
MIN_AREA = 0.02


def clean(cutout: Image.Image) -> Image.Image | None:
    """Оставляет вещь: срезает тонкое (вешалку), берёт самый большой кусок, обрезает поля.

    None — вещи на кадре почти нет или модель её потеряла: фронт покажет обычное фото.
    """
    from scipy import ndimage

    rgba = np.asarray(cutout.convert("RGBA")).copy()
    alpha = rgba[..., 3]
    mask = alpha > ALPHA_EDGE
    radius = max(1, round(THIN_PART * max(mask.shape)))
    y, x = np.ogrid[-radius : radius + 1, -radius : radius + 1]
    disk = x * x + y * y <= radius * radius
    body = ndimage.binary_opening(mask, structure=disk)
    labels, count = ndimage.label(body)
    if count == 0:
        return None
    sizes = ndimage.sum(body, labels, range(1, count + 1))
    largest = labels == 1 + int(np.argmax(sizes))
    if largest.sum() < MIN_AREA * mask.size:
        return None
    # Открытие подъедает край вещи — возвращаем его, мягкие края берём из исходной маски
    keep = ndimage.binary_dilation(largest, structure=disk)
    rgba[..., 3] = np.where(keep, alpha, 0)
    return frame(rgba)


def frame(rgba: np.ndarray) -> Image.Image | None:
    """Обрезает прозрачные поля и оставляет вокруг вещи поле PADDING. None — непрозрачного нет."""
    rows, cols = np.nonzero(rgba[..., 3] > ALPHA_EDGE)
    if not len(rows):
        return None
    top, bottom, left, right = rows.min(), rows.max() + 1, cols.min(), cols.max() + 1
    pad = round(PADDING * max(right - left, bottom - top))
    trimmed = Image.fromarray(rgba[top:bottom, left:right])
    framed = Image.new("RGBA", (trimmed.width + 2 * pad, trimmed.height + 2 * pad), (0, 0, 0, 0))
    framed.paste(trimmed, (pad, pad))
    return framed


class NotPng(Exception):
    """Не PNG или больше MANUAL_MAX_SIDE."""


class NothingLeft(Exception):
    """Стёрли всё: ни одного непрозрачного пикселя."""


# Своя вырезка с фронта: ластик работает по картинке не больше исходного фото с полями
MANUAL_MAX_SIDE = 2048


def save_manual(photo_id: int, data: bytes) -> None:
    """Вещь без фона, подчищенная вручную (API.md, PUT /photos/{id}/cutout): заменяет прежнюю.

    Фоновое вырезание её уже не перезапишет — оно пишет только туда, где cutout_path пустой.
    """
    try:
        with Image.open(io.BytesIO(data)) as image:
            if image.format != "PNG" or max(image.size) > MANUAL_MAX_SIDE:
                raise NotPng
            rgba = np.asarray(image.convert("RGBA")).copy()
    except (UnidentifiedImageError, OSError):
        raise NotPng
    framed = frame(rgba)
    if framed is None:
        raise NothingLeft

    with SessionLocal() as db:
        photo = db.get(Photo, photo_id)
        original = PurePosixPath(photo.path)
        path = str(original.with_name(f"{original.stem}-{secrets.token_urlsafe(6)}.png"))
        previous = photo.cutout_path
        framed.save(MEDIA_DIR / path, "PNG", optimize=True)
        photo.cutout_path = path
        db.commit()
    if previous:
        (MEDIA_DIR / previous).unlink(missing_ok=True)


def save_cutout(
    photo_id: int,
    cutout: Image.Image | None = None,
    remove_background: Callable[[Image.Image], Image.Image] = recognition.remove_background,
    redo: bool = False,
) -> bool:
    """Вырезает вещь и запоминает путь в photos.cutout_path. True — вырезанная вещь есть.

    cutout — фото без фона, если его уже сделало распознавание; нет — убираем фон сами.
    Уже вырезанную вещь не трогаем; redo — вырезать заново (scripts/make_cutouts.py).
    """
    with SessionLocal() as db:
        photo = db.get(Photo, photo_id)
        if photo is None or (photo.cutout_path is not None and not redo):
            return photo is not None
        # У каждой попытки свой файл: распознавание и сохранение вещи вырезают одно фото
        # параллельно, и проигравшая попытка удаляет только своё
        original = PurePosixPath(photo.path)
        path = str(original.with_name(f"{original.stem}-{secrets.token_urlsafe(6)}.png"))
        previous = photo.cutout_path
        source = MEDIA_DIR / photo.path

    if cutout is None:
        with Image.open(source) as image:
            cutout = remove_background(image.convert("RGB"))
    cutout = clean(cutout)
    if cutout is None:
        # Заново не вышло — прежняя вырезанная вещь остаётся
        return False
    file = MEDIA_DIR / path
    cutout.save(file, "PNG", optimize=True)

    with SessionLocal() as db:
        # Пока вырезали, фото могли удалить или вырезать параллельным запросом — тогда файл лишний
        query = update(Photo).where(Photo.id == photo_id)
        if not redo:
            query = query.where(Photo.cutout_path.is_(None))
        saved = db.execute(query.values(cutout_path=path)).rowcount
        db.commit()
    if not saved:
        file.unlink(missing_ok=True)
    elif previous:
        # Вырезали заново — прежний файл больше не нужен
        (MEDIA_DIR / previous).unlink(missing_ok=True)
    return bool(saved)


def save_cutout_quietly(photo_id: int, cutout: Image.Image | None = None) -> None:
    """Для фоновой задачи: вещь уже сохранена, ошибка вырезания её не отменяет — останется обычное фото."""
    try:
        save_cutout(photo_id, cutout)
    except Exception:
        logger.exception("Не удалось вырезать вещь с фото %s", photo_id)
