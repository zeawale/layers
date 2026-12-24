# Схема базы

Ответственная: Настя. Дедлайн первой версии — 28 сентября.

Правила:
- Названия таблиц — множественное число в нижнем регистре: `users`, `items`.
- Названия полей — `snake_case`.
- Первичный ключ — `id`. Исключение — таблицы-связки, у них составной ключ из двух внешних.
- Внешний ключ — `<таблица_в_единственном_числе>_id`: `user_id`, `item_id`.
- У каждой пользовательской сущности есть `user_id` — без него нельзя отличить свои вещи от чужих. У таблиц-связок его нет: владелец определяется через родителя.
- Даты создания и изменения: `created_at`, `updated_at`.
- Названия атрибутов одежды берём из `docs/attributes.md`, не придумываем заново. Допустимые значения проверяет бэк (Pydantic), в базе они хранятся как `text`. Короткие списки не из справочника (`weather_records.condition`, `outfits.rating`) база проверяет сама.
- Форматы объектов в ответах API — в `docs/API.md`. Если поле есть в объекте API, оно либо хранится здесь, либо ниже написано, как оно вычисляется.

## Диаграмма

На диаграмме только ключи: какие таблицы есть и как связаны. Поля — в таблицах ниже, здесь их не дублируем, чтобы картинка не расходилась с текстом. Добавила таблицу — добавь её и сюда.

```mermaid
erDiagram
    users ||--o{ items : "владеет"
    users ||--o{ photos : "загрузил"
    users ||--o{ outfits : "получает"
    users ||--o{ weather_records : "погода по городу"
    users ||--o{ password_reset_tokens : "сброс пароля"
    photos |o--o| items : "фото вещи"
    photos |o--o| users : "фото профиля"
    items ||--o{ item_seasons : "сезоны"
    weather_records ||--o{ outfits : "погода комплекта"
    outfits ||--o{ outfit_items : "состоит из"
    items ||--o{ outfit_items : "входит в"
    users ||--o{ looks : "собрал"
    looks ||--o{ look_items : "состоит из"
    items ||--o{ look_items : "входит в"

    users {
        int id PK
        int avatar_photo_id FK "unique"
    }
    password_reset_tokens {
        int id PK
        int user_id FK
    }
    photos {
        int id PK
        int user_id FK
    }
    items {
        int id PK
        int user_id FK
        int photo_id FK "unique"
    }
    item_seasons {
        int item_id PK, FK
        text season PK
    }
    weather_records {
        int id PK
        int user_id FK
    }
    outfits {
        int id PK
        int user_id FK
        int weather_record_id FK
    }
    outfit_items {
        int outfit_id PK, FK
        int item_id PK, FK
    }
    looks {
        int id PK
        int user_id FK
    }
    look_items {
        int look_id PK, FK
        int item_id PK, FK
    }
    partner_products {
        int id PK
    }
```

## Таблицы

### users

| Поле | Тип | Ограничения | Описание |
|---|---|---|---|
| id | serial | PK | |
| email | text | unique, not null | |
| password_hash | text | not null | Пароль в открытом виде не хранится никогда |
| password_changed_at | timestamptz | | когда пароль меняли (сброс или смена из профиля); токены, выданные раньше, бэк не принимает. `null` — не меняли |
| name | text | | как обращаться, до 50 символов; `null` — не указано |
| city | text | | название города; `null`, пока пользователь не указал |
| lat | numeric | | координаты города, округлены до 2 знаков; заполняет бэк (геокодер Open-Meteo, Nominatim или подсказка `GET /geo/cities`) |
| lon | numeric | | |
| styles | text[] | not null, default '{}' | значения из attributes.md: style, можно несколько; пусто — не выбран, подходят все (до 2026-12-14 — одно поле `style`) |
| liked_colors | text[] | not null, default '{}' | значения из attributes.md: color |
| disliked_colors | text[] | not null, default '{}' | значения из attributes.md: color |
| avatar_photo_id | int | FK → photos.id, unique, on delete set null | фото профиля; `null` — нет фото. Фото, привязанное к вещи, сюда привязать нельзя (проверяет бэк) |
| figure | jsonb | | фигура в конструкторе: `body`, `size`, `legs`, `hair`, `hair_color`, значения — API.md, «Фигура»; `null` — по умолчанию (с 2026-12-14) |
| created_at | timestamptz | not null, default now() | |
| updated_at | timestamptz | not null, default now() | |

`onboarding_completed` из объекта User не хранится — вычисляется: `city` не `null`. Стиль и цвета в онбординге можно пропустить.

### password_reset_tokens

Одноразовые токены для «Забыли пароль?». Хранится хеш токена, а не сам токен: если базу кто-то прочитает, по хешу сбросить чужой пароль нельзя — как с паролями.

| Поле | Тип | Ограничения | Описание |
|---|---|---|---|
| id | serial | PK | |
| user_id | int | FK → users.id, on delete cascade, not null | |
| token_hash | text | unique, not null | SHA-256 от токена из письма |
| expires_at | timestamptz | not null | `created_at` + 60 минут |
| used_at | timestamptz | | когда использован; `null` — ещё нет |
| created_at | timestamptz | not null, default now() | для лимита «не чаще раза в минуту» |

Токен рабочий, если `used_at` пустой и `expires_at` в будущем. Новый запрос сброса помечает все прошлые рабочие токены пользователя использованными. Объект `preferences` в API — это `styles`, `liked_colors`, `disliked_colors`.

### photos

Фото живёт отдельно от вещи: сначала загружается файл (`POST /photos`), потом создаётся вещь со ссылкой на него. Так одно фото используется и для распознавания, и для вещи.

| Поле | Тип | Ограничения | Описание |
|---|---|---|---|
| id | serial | PK | |
| user_id | int | FK → users.id, not null | кто загрузил; чужое фото к вещи привязать нельзя |
| path | text | not null | путь к файлу на диске, не сам файл |
| cutout_path | text | | путь к PNG с вырезанной вещью без фона; `null` — ещё не вырезали, не вышло или фото профиля |
| created_at | timestamptz | not null, default now() | |

Фото без вещи старше суток бэк удаляет вместе с файлом (`created_at` для этого и нужен). Фото профиля (`users.avatar_photo_id`) не трогает: оно тоже без вещи, но не брошенное.

### items

Вещи гардероба. Поля берём из справочника атрибутов.

| Поле | Тип | Ограничения | Описание |
|---|---|---|---|
| id | serial | PK | |
| user_id | int | FK → users.id, not null | |
| name | text | not null | название для интерфейса и текста объяснения, до 100 символов |
| category | text | not null | значение из attributes.md: category |
| color | text | not null | значение из attributes.md: color |
| warmth | smallint | not null, 1–5 | значение из attributes.md: warmth |
| styles | text[] | not null, default '{}' | значения из attributes.md: style, можно несколько; пусто — подходит под любой стиль (до 2026-12-14 — одно поле `style`) |
| water_resistance | boolean | not null, default false | значение из attributes.md: water_resistance |
| photo_id | int | FK → photos.id, unique, on delete set null | `null` — вещь без фото; одно фото — одна вещь |
| created_at | timestamptz | not null, default now() | |
| updated_at | timestamptz | not null, default now() | |

Сезоны — в `item_seasons`, потому что их может быть несколько.

Индекс по `user_id`: гардероб всегда выбирается по пользователю.

### item_seasons

У одной вещи может быть несколько сезонов сразу (например, куртка на демисезон и зиму), поэтому это отдельная таблица, а не поле. Ни одной записи у вещи — всесезонная.

| Поле | Тип | Ограничения | Описание |
|---|---|---|---|
| item_id | int | FK → items.id, on delete cascade, not null | |
| season | text | not null | значение из attributes.md: season |

Первичный ключ — пара (`item_id`, `season`).

### weather_records

Погода на день — кеш прогноза, чтобы не дёргать Open-Meteo на каждый запрос, и одновременно снимок погоды, на которой собран комплект. Поля один в один с объектом Weather из API.md.

| Поле | Тип | Ограничения | Описание |
|---|---|---|---|
| id | serial | PK | |
| user_id | int | FK → users.id, not null | погода берётся по городу из профиля |
| date | date | not null | |
| city | text | not null | город на момент запроса |
| temp_min | numeric | not null | °C |
| temp_max | numeric | not null | °C |
| feels_like | numeric | not null | минимальная «ощущается как» за светлое время |
| wind_speed | numeric | not null | м/с |
| precipitation | numeric | not null | мм за день |
| precipitation_probability | smallint | 0–100 | вероятность осадков за день, %; `null` — Open-Meteo не отдал |
| condition | text | not null, только `clear`, `cloudy`, `rain`, `snow` | сводится из кодов Open-Meteo на бэке |
| fetched_at | timestamptz | not null, default now() | момент запроса к Open-Meteo |
| timezone | text | not null | часовой пояс города из ответа Open-Meteo, например `Europe/Moscow` |

Уникальность — пара (`user_id`, `date`): на день одна запись, при обновлении кеша (раз в час) она перезаписывается, а не добавляется новая.

`timezone` нужен, чтобы понимать, какое у пользователя «сегодня»: без него запись, полученная в 23:50, ещё час считалась бы свежей и после полуночи, и утром человек увидел бы вчерашнюю погоду. В API его нет, это внутреннее поле кеша. Запись свежая, если `fetched_at` не старше часа, `date` — сегодня в этом часовом поясе и `city` совпадает с городом в профиле.

### outfits

Комплекты. На день у пользователя может быть несколько вариантов (не больше лимита из настроек бэка, по умолчанию 3): каждый «другой вариант» — новый комплект. Все варианты хранятся, один из них выбран — это комплект дня, он же попадает в историю.

| Поле | Тип | Ограничения | Описание |
|---|---|---|---|
| id | serial | PK | |
| user_id | int | FK → users.id, not null | |
| date | date | not null | день, на который собран комплект |
| variant | smallint | not null, ≥ 1 | номер варианта за день: 1, 2, 3 |
| selected | boolean | not null, default false | выбран как комплект дня |
| weather_record_id | int | FK → weather_records.id, not null | погода, на которой собран |
| explanation | text | not null | текстовое объяснение выбора движка |
| missing | text[] | not null, default '{}' | категории, которых не хватило в гардеробе |
| rating | text | только `like`, `dislike` | `null` — не оценён |
| worn | boolean | not null, default false | надел ли комплект |
| custom | boolean | not null, default false | собран вручную в конструкторе (`POST /outfit/today/custom`), а не движком; в лимит вариантов не входит (с 2026-12-14) |
| figure | jsonb | | образ фигуры, с которым комплект собрали в конструкторе: те же поля, что у `users.figure`; `null` — показывать с фигурой из профиля (с 2026-12-24) |
| feedback_at | timestamptz | | когда оценили; `null` — не оценён, тогда в API `feedback: null` |
| created_at | timestamptz | not null, default now() | |

Уникальность: пара (`user_id`, `date`, `variant`) — два третьих варианта за день быть не может; и частичный уникальный индекс по (`user_id`, `date`) где `selected = true` — выбран ровно один вариант. Второе база проверит сама, даже если в коде бэка будет ошибка. Смена выбора — в одной транзакции: снять `selected` со старого, поставить новому.

Оценка хранится прямо в комплекте, потому что она одна на комплект (повторный запрос перезаписывает) — отдельная таблица тут не нужна. `missing` хранится, а не пересчитывается: комплект на день считается один раз и потом отдаётся тот же самый.

### outfit_items

Связь комплекта с вещами, которые в него входят.

| Поле | Тип | Ограничения | Описание |
|---|---|---|---|
| outfit_id | int | FK → outfits.id, on delete cascade, not null | |
| item_id | int | FK → items.id, on delete cascade, not null | |
| position | smallint | null, ≥ 0 | слой на фигуре: 0 — самый нижний; `null` — своего порядка нет (вариант движка) |
| dx | real | not null, default 0, от −0.5 до 0.5 | сдвиг вещи пальцем по ширине фигуры, доля |
| dy | real | not null, default 0, от −0.5 до 0.5 | сдвиг по высоте фигуры, доля |
| scale | real | not null, default 1, от 0.5 до 2 | масштаб вещи пальцами |
| rotate | real | not null, default 0, от −180 до 180 | поворот вещи пальцами, градусы по часовой |
| half | text | null, одно из `left`, `right`, `whole` | какая часть вещи на фигуре: левая половина, правая или вещь целиком; `null` — как решит фигура |

Слой и положение вещи — те же поля, что у `look_items`: их пишет `POST /outfit/today/custom`, чтобы свой комплект дня лежал на фигуре как в конструкторе (с 2026-12-23). У вариантов движка `position` пустой, остальное по умолчанию.

Первичный ключ — пара (`outfit_id`, `item_id`). Отдельный индекс по `item_id`: первичный ключ начинается с `outfit_id` и поиску по вещи не помогает, а по вещи ищут история носки и удаление вещи.

Удалённая вещь пропадает из всех комплектов, где была, включая сегодняшний: её строки здесь удаляются каскадом. Сами комплекты остаются вместе с погодой, объяснением, оценкой и отметкой «надет» — история не теряет дни. `explanation` не переписывается и может упоминать вещь, которой в комплекте уже нет. Решено 7 октября (см. API.md, `DELETE /items/{id}`).

### looks

«Мои комплекты» — собранные в конструкторе (с 2026-12-14). Без даты и погоды: это не комплект дня.

| Поле | Тип | Ограничения | Описание |
|---|---|---|---|
| id | serial | PK | |
| user_id | int | FK → users.id, not null | индекс: список комплектов человека |
| name | text | | до 50 символов; `null` — без названия |
| figure | jsonb | | образ фигуры комплекта: те же поля, что у `users.figure`, снимок на момент сохранения; `null` — показывать с фигурой из профиля, так у комплектов до 2026-12-24 |
| created_at | timestamptz | not null, default now() | |
| updated_at | timestamptz | not null, default now() | сортировка списка; меняется и при правке вещей |

Не больше 100 комплектов на человека — проверяет бэк.

### look_items

Вещи комплекта в порядке слоёв.

| Поле | Тип | Ограничения | Описание |
|---|---|---|---|
| look_id | int | FK → looks.id, on delete cascade, not null | |
| item_id | int | FK → items.id, on delete cascade, not null | |
| position | smallint | not null, ≥ 0 | слой: 0 — самый нижний |
| dx | real | not null, default 0, от −0.5 до 0.5 | сдвиг вещи пальцем по ширине фигуры, доля |
| dy | real | not null, default 0, от −0.5 до 0.5 | сдвиг по высоте фигуры, доля |
| scale | real | not null, default 1, от 0.5 до 2 | масштаб вещи пальцами |
| rotate | real | not null, default 0, от −180 до 180 | поворот вещи пальцами, градусы по часовой |
| half | text | null, одно из `left`, `right`, `whole` | какая часть вещи на фигуре: левая половина, правая или вещь целиком; `null` — как решит фигура |

Первичный ключ — пара (`look_id`, `item_id`): одна вещь в комплекте один раз. Отдельный индекс по `item_id` — для удаления вещи, как у `outfit_items`. Пересборка комплекта заменяет его строки целиком, поэтому уникальность `position` в базе не проверяем.

### История носки

Отдельной таблицы нет — она выводится: вещь носили в день `outfits.date`, если она есть в `outfit_items` комплекта с `worn = true`. `worn = true` бывает только у выбранного варианта (это проверяет бэк). Движку для правила «вчера надевали — сегодня не предлагаем» этого достаточно, а две таблицы с одной и той же правдой разъехались бы.

### partner_products

Партнёрские товары. Этап 5 (к 7 декабря), формат согласован 2026-10-25 вместе с разделом «Партнёрские товары» в API.md. Каталог заполняется вручную скриптом `backend/scripts/partner_catalog.py`: повторный запуск ищет товар по `url` и обновляет его, а не добавляет второй раз (#73).

| Поле | Тип | Ограничения | Описание |
|---|---|---|---|
| id | serial | PK | |
| name | text | not null | |
| shop | text | not null | название магазина |
| price | integer | | цена в рублях; `null` — магазин не указал |
| url | text | not null, unique | страница товара в магазине |
| image_url | text | | картинка из магазина; `null` — нет |
| category | text | not null | значение из attributes.md: category |
| color | text | | значение из attributes.md: color; `null` — любой |
| style | text | | значение из attributes.md: style; `null` — любой |
| warmth | smallint | not null, check 1–5 | теплота, как `items.warmth`: товар подходит, если отличается от нужной не больше чем на 1 |
| water_resistance | boolean | not null, default false | главный сценарий партнёрки — «нет дождевика, вот дождевик» |

## Связи

- `users` → `items`, `photos`, `outfits`, `weather_records`, `password_reset_tokens`: один пользователь — много (один-ко-многим).
- `users` → `photos` через `avatar_photo_id`: у пользователя не больше одного фото профиля.
- `items` → `photos`: у вещи не больше одного фото, фото может быть без вещи (пока не привязали или после отвязки).
- `items` → `item_seasons`: одна вещь — несколько сезонов (один-ко-многим).
- `outfits` → `weather_records`: много комплектов — одна погодная запись (все варианты одного дня собраны на одной погоде).
- `outfits` ↔ `items` через `outfit_items`: многие-ко-многим — в одном комплекте несколько вещей, одна вещь входит в разные комплекты в разные дни.
- `users` → `looks`: один пользователь — много своих комплектов; `looks` ↔ `items` через `look_items`: многие-ко-многим, с порядком слоёв.
- `partner_products` ни к чему не привязана — подбирается на лету по совпадению `category`, `color`, `style`, `warmth`, `water_resistance` с тем, чего не хватило в `missing` (API.md, «Как бэк подбирает товары»).
