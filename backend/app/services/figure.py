"""Фигура в конструкторе комплектов: значения полей User.figure (API.md, «Фигура»).

Рисунки — во фронте, у каждого значения свой. Здесь тот же список, чтобы бэк
не сохранил то, что фронт не сумеет нарисовать.
"""

FIGURE = {
    "body": ["female", "male"],
    "size": ["s", "m", "l"],
    "legs": ["short", "normal", "long"],
    "hair": ["none", "buzz", "short", "pixie", "bob", "lob", "long", "wavy", "curly", "ponytail", "bun", "braid"],
    "hair_color": ["black", "dark_brown", "brown", "blonde", "red", "gray", "pink", "blue"],
}
