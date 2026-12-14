"""Вырезает вещи без фона для фото, загруженных до того, как это стало делаться само.

Новые вещи вырезаются в фоне при сохранении (API.md, Photo). Этот скрипт — для
гардероба, который уже лежит в базе. Повторный запуск берёт только невырезанные.

    docker compose exec -T backend python scripts/make_cutouts.py

--model birefnet-general-lite вырезает чище, особенно тёмные вещи на тёмной
двери, но на одно фото берёт около 7 ГБ памяти и 10 с (HANDBOOK, 8). Поэтому
бэк на нём не работает, а гардероб для показа можно разово перевырезать, когда
памяти хватает: модель rembg скачает сама (220 МБ), --redo перевырежет все фото.
"""

import argparse
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import select  # noqa: E402

from app.database import SessionLocal  # noqa: E402
from app.models import Item, Photo  # noqa: E402
from app.services import recognition  # noqa: E402
from app.services.cutout import save_cutout  # noqa: E402


def main() -> int:
    parser = argparse.ArgumentParser(description="Вещи без фона для уже загруженных фото")
    parser.add_argument("--model", help="модель rembg вместо той, что у бэка (u2net)")
    parser.add_argument("--redo", action="store_true", help="вырезать заново и уже вырезанные")
    args = parser.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")

    remove_background = recognition.remove_background
    if args.model:
        remove_background = other_model(args.model)
    with SessionLocal() as db:
        # Только фото вещей: фото профиля вырезать незачем
        query = select(Photo.id).join(Item, Item.photo_id == Photo.id).order_by(Photo.id)
        if not args.redo:
            query = query.where(Photo.cutout_path.is_(None))
        ids = db.scalars(query).all()
    print(f"Фото: {len(ids)}")
    failed = lost = 0
    started = time.time()
    for number, photo_id in enumerate(ids, start=1):
        try:
            if not save_cutout(photo_id, remove_background=remove_background, redo=args.redo):
                lost += 1
        except Exception as error:
            failed += 1
            print(f"фото {photo_id}: ошибка ({error})")
        if number % 10 == 0 or number == len(ids):
            print(f"{number}/{len(ids)}, {time.time() - started:.0f} с", flush=True)
    print(f"Готово. Модель не нашла вещь (останется обычное фото): {lost}, ошибок: {failed}")
    return 1 if failed else 0


def other_model(name: str):
    import onnxruntime
    from rembg import new_session, remove

    options = onnxruntime.SessionOptions()
    # Без арены память после каждого фото возвращается: с ней BiRefNet копит гигабайты
    options.enable_cpu_mem_arena = False
    session = new_session(name, sess_opts=options)
    return lambda image: remove(image, session=session)


if __name__ == "__main__":
    sys.exit(main())
