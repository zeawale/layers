<div align="center">

# Layers

**Веб-сервис персональных рекомендаций одежды по погоде и цифровому гардеробу**

<a href="https://github.com/users/zeawale/projects/2"><img src="https://img.shields.io/badge/%D0%94%D0%BE%D1%81%D0%BA%D0%B0_%D0%B7%D0%B0%D0%B4%D0%B0%D1%87-2e4636?style=for-the-badge&logo=github&logoColor=f4f1ea" alt="Доска задач"></a> <a href="docs/API.md"><img src="https://img.shields.io/badge/API-c96f4a?style=for-the-badge&logo=swagger&logoColor=f4f1ea" alt="API"></a> <a href="docs/HANDBOOK.md"><img src="https://img.shields.io/badge/Handbook-9a6f16?style=for-the-badge&logo=readthedocs&logoColor=f4f1ea" alt="Handbook"></a> <a href="docs/ideas.md"><img src="https://img.shields.io/badge/%D0%98%D0%B4%D0%B5%D0%B8-6f6a60?style=for-the-badge" alt="Идеи"></a>

<img src="https://img.shields.io/badge/Python-2e4636?style=flat-square&logo=python&logoColor=f4f1ea" alt="Python"> <img src="https://img.shields.io/badge/FastAPI-2e4636?style=flat-square&logo=fastapi&logoColor=f4f1ea" alt="FastAPI"> <img src="https://img.shields.io/badge/SQLAlchemy-2e4636?style=flat-square&logo=sqlalchemy&logoColor=f4f1ea" alt="SQLAlchemy"> <img src="https://img.shields.io/badge/PostgreSQL-2e4636?style=flat-square&logo=postgresql&logoColor=f4f1ea" alt="PostgreSQL"> <img src="https://img.shields.io/badge/React-2e4636?style=flat-square&logo=react&logoColor=f4f1ea" alt="React"> <img src="https://img.shields.io/badge/Vite-2e4636?style=flat-square&logo=vite&logoColor=f4f1ea" alt="Vite"> <img src="https://img.shields.io/badge/MUI-2e4636?style=flat-square&logo=mui&logoColor=f4f1ea" alt="MUI"> <img src="https://img.shields.io/badge/CLIP-2e4636?style=flat-square&logo=pytorch&logoColor=f4f1ea" alt="CLIP"> <img src="https://img.shields.io/badge/Open--Meteo-2e4636?style=flat-square" alt="Open-Meteo"> <img src="https://img.shields.io/badge/Docker-2e4636?style=flat-square&logo=docker&logoColor=f4f1ea" alt="Docker"> <img src="https://img.shields.io/badge/Figma-2e4636?style=flat-square&logo=figma&logoColor=f4f1ea" alt="Figma">

Учебный проект по предмету «проектная деятельность», СПбГУТ им. Бонч-Бруевича

</div>

https://github.com/user-attachments/assets/7cf5ab9f-4028-4ad4-a9d9-33fd33f32502

Пользователь заносит вещи в цифровой гардероб, сервис каждый день предлагает
комплект по прогнозу погоды, стилевым предпочтениям и истории оценок — и
объясняет свой выбор словами. Если подходящей вещи нет, предлагает товар
партнёрского магазина.

<table>
  <tr>
    <td align="center" width="25%"><img src="docs/img/screen-today.jpg" alt="Главный экран: погода и комплект"><br><sub><b>Комплект на сегодня</b><br>погода и вещи из гардероба</sub></td>
    <td align="center" width="25%"><img src="docs/img/screen-wardrobe.jpg" alt="Гардероб"><br><sub><b>Цифровой гардероб</b><br>сетка вещей и поиск</sub></td>
    <td align="center" width="25%"><img src="docs/img/screen-recognized.jpg" alt="Форма вещи после распознавания"><br><sub><b>Вещь по фото</b><br>категория и цвет сами</sub></td>
    <td align="center" width="25%"><img src="docs/img/screen-history.jpg" alt="История комплектов"><br><sub><b>История</b><br>комплекты и оценки за 30 дней</sub></td>
  </tr>
</table>

## Стек

| Часть | Чем делаем |
|---|---|
| База | PostgreSQL 16 |
| Бэкенд | Python 3.12, FastAPI, SQLAlchemy 2 |
| Фронтенд | React 18, Vite, MUI, react-router |
| Погода | Open-Meteo |
| Распознавание | CLIP (категория), rembg + k-means (цвет) |
| Запуск | Docker Compose |

## Запуск

Нужен установленный Docker Desktop.

```bash
git clone <адрес репозитория>
cd layers
cp .env.example .env
docker compose up
```

Что должно получиться:

- бэкенд — http://localhost:8000
- документация API (Swagger) — http://localhost:8000/docs
- фронтенд — http://localhost:5173

По адресу фронта после короткой заставки открывается приветственный экран
«Что надеть сегодня — решим вместе» с кнопкой «Начать». Если не открывается
Swagger — бэкенд не поднялся, смотри логи: `docker compose logs backend`.

Первый запуск долгий: качаются образы, ставятся зависимости и модели
распознавания фото — в сумме около 15 минут и 4,5 ГБ на диске (образ бэкенда
3,8 ГБ, остальное — Postgres и Node). Дальше секунды.
Пересборка нужна только после правки `requirements.txt`, и модели при этом
заново не качаются. Docker Desktop нужно хотя бы 4 ГБ памяти (Settings →
Resources): распознавание держит модели в памяти, около 2 ГБ.

Первое распознавание фото после старта бэкенда долгое — модели загружаются
в память: сразу после сборки секунд 50, в следующие запуски около 10. Дальше
несколько секунд на фото.

Перед защитой, после запуска бэкенда, одно фото распознай заранее — добавь
любую вещь с фото. Тогда модели уже будут в памяти, и на показе распознавание
пройдёт за несколько секунд.

### Полезные команды

```bash
docker compose up -d          # запустить в фоне
docker compose logs -f backend  # смотреть логи бэкенда
docker compose down           # остановить
docker compose down -v        # остановить и снести базу вместе с данными
docker compose build backend  # пересобрать после правки requirements.txt
```

### Миграции базы

Таблицы создаёт Alembic. В Docker Compose бэкенд при старте сам выполняет
`alembic upgrade head`, руками ничего запускать не надо.

Поменяла модель в `backend/app/models/` — добавь миграцию в том же PR:

```bash
docker compose exec backend alembic revision --autogenerate -m "что поменялось"
```

Файл появится в `backend/alembic/versions/`. Открой его и проверь глазами:
autogenerate не всё видит сам (например, переименование поля он поймёт как
удаление и добавление).

### Без докера

Если докер капризничает, бэкенд и фронт можно поднять руками — но база всё
равно нужна, проще оставить её в докере.

```bash
# бэкенд
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload

# фронтенд
cd frontend
npm install
npm run dev
```

## Структура

```
layers/
├── backend/            бэкенд на FastAPI
│   ├── alembic/          миграции базы
│   ├── media/            загруженные фото (в git не попадают)
│   ├── scripts/          скачивание моделей распознавания при сборке образа
│   └── app/
│       ├── config.py     настройки из переменных окружения
│       ├── database.py   подключение к базе, сессии
│       ├── main.py       точка входа
│       ├── engine/       движок подбора комплектов и его тестовые входы
│       ├── models/       таблицы (SQLAlchemy)
│       ├── routers/      эндпоинты
│       ├── schemas/      форматы запросов и ответов (Pydantic)
│       └── services/     логика: погода, фото, почта, распознавание
├── frontend/           фронтенд на React
│   └── src/
│       ├── api/          единственное место, где знаем адрес бэкенда
│       ├── components/   переиспользуемые куски интерфейса
│       └── pages/        экраны
├── docs/
│   ├── HANDBOOK.md       как работаем: гит, ревью, сроки, принятые решения
│   ├── API.md            источник правды по эндпоинтам
│   ├── attributes.md     справочник атрибутов одежды
│   ├── db-schema.md      схема базы
│   └── engine.md         как бэк вызывает движок подбора
├── CLAUDE.md           правила для ИИ-ассистентов
└── docker-compose.yml
```

## Что уже работает

Какие разделы `API.md` уже есть на бэке, видно по отметке «Бэк готов» рядом
со статусом раздела. Попробовать руками — Swagger на http://localhost:8000/docs.
Движок подбора проверяется без Docker и базы: из папки `backend` команда
`python -m app.engine.run_cases` прогоняет тестовые гардеробы и печатает
комплект и объяснение, `python -m pytest app/engine` — тесты.

Демо-пользователь `demo@example.com` с гардеробом на 30 вещей (пароль — `DEMO_PASSWORD`
в `.env`): `docker compose exec -T backend python scripts/demo_wardrobe.py`. С фото —
положить их в `backend/media/demo` и добавить `--photos media/demo`.

Каталог партнёрских товаров — из `backend/scripts/partner_catalog.json`:
`docker compose exec -T backend python scripts/partner_catalog.py`. Повторный запуск
обновляет товары по ссылке, а не добавляет второй раз.

Письма сброса пароля без настроенной почты не уходят, а печатаются в лог:
`docker compose logs backend` (см. `.env.example`, раздел про почту).

## Секреты

Всё, что нельзя показывать, живёт в `.env` — он в `.gitignore` и в репозиторий
не попадает. Когда добавляешь новую переменную, добавь её и в `.env.example`
с безопасной заглушкой, иначе у остальных ничего не заведётся.

## Как работаем с гитом

Подробно, с командами по шагам, — в [docs/HANDBOOK.md](docs/HANDBOOK.md).

- `main` защищён, напрямую в него не пушим.
- Ветка на задачу: `feat/wardrobe-list`, `fix/login-error`.
- Изменения попадают в `main` только через pull request с ревью.
- Перед тем как открыть PR, подтяни свежий `main`: `git pull --rebase origin main`.

## Кто что делает

| Кто | Зона |
|---|---|
| Ника | Бэкенд, API, авторизация, гардероб, погода, движок подбора, распознавание, докер, ревью |
| Саша | Фронтенд: вход, онбординг, гардероб, главный экран, история |
| Настя | Справочник атрибутов, схема и наполнение базы, тестовые входы движка, эксперимент по точности |

## Сроки

| Дата | Что готово |
|---|---|
| 28 сентября | Справочник атрибутов, схема базы, `API.md`, макеты |
| 12 октября | Авторизация, каркас приложения |
| 26 октября | Гардероб работает целиком |
| **9 ноября** | **Первая рекомендация по погоде на экране** |
| 23 ноября | Оценки, история носки, распознавание фото |
| 7 декабря | Партнёрские товары, эксперимент по точности |
| 21 декабря | Отчёт написан |
| 5 января | Код закончен и проверен с нуля, презентация и прогон защиты |
