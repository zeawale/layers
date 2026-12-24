// Подписи вариантов фигуры для экрана «Причёска и фигура». Значения — API.md, «Фигура»: рисунок каждого — в shapes.js
export const BODY_OPTIONS = [
  { value: 'female', label: 'Женская' },
  { value: 'male', label: 'Мужская' },
]
export const SIZE_OPTIONS = [
  { value: 's', label: 'S' },
  { value: 'm', label: 'M' },
  { value: 'l', label: 'L' },
]
export const LEGS_OPTIONS = [
  { value: 'short', label: 'Короче' },
  { value: 'normal', label: 'Обычные' },
  { value: 'long', label: 'Длиннее' },
]
export const HAIR_OPTIONS = [
  { value: 'none', label: 'Без волос' },
  { value: 'buzz', label: 'Под машинку' },
  { value: 'short', label: 'Короткая' },
  { value: 'pixie', label: 'Пикси' },
  { value: 'bob', label: 'Каре' },
  { value: 'lob', label: 'Удлинённое каре' },
  { value: 'long', label: 'Длинные' },
  { value: 'wavy', label: 'Волны' },
  { value: 'curly', label: 'Кудри' },
  { value: 'ponytail', label: 'Хвост' },
  { value: 'bun', label: 'Пучок' },
  { value: 'braid', label: 'Коса' },
]
export const HAIR_COLOR_OPTIONS = [
  { value: 'black', label: 'Чёрный' },
  { value: 'dark_brown', label: 'Тёмно-каштановый' },
  { value: 'brown', label: 'Каштановый' },
  { value: 'blonde', label: 'Светлый' },
  { value: 'red', label: 'Рыжий' },
  { value: 'gray', label: 'Седой' },
  { value: 'pink', label: 'Розовый' },
  { value: 'blue', label: 'Синий' },
]

// Фигура по умолчанию — пока человек не настроил свою (API.md, «Фигура»)
export const DEFAULT_FIGURE = { body: 'female', size: 'm', legs: 'normal', hair: 'bob', hair_color: 'brown' }

// Две фигуры выглядят одинаково: все поля совпали
export const sameFigure = (a, b) => Object.keys(DEFAULT_FIGURE).every((key) => a[key] === b[key])
