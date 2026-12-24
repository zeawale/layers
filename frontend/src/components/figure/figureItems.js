import { itemPhotoUrl } from '../../api/photos.js'
import { layerRank } from './shapes.js'

// На фигуру встают только вещи без фона (cutout_url): фото с фоном закрыло бы фигуру прямоугольником.
// Остальные показываем маленькими плитками рядом (HANDBOOK 8, «Комплект дня на фигуре»)
export const onFigure = (item) => Boolean(item.photo?.cutout_url)

// Как вещь лежит на фигуре, пока человек её не трогал (API.md, Look, shifts)
export const PLACE_DEFAULT = { dx: 0, dy: 0, scale: 1, rotate: 0, half: null }

// Вещь для FigureView: рамка зависит от категории, картинка — вещь без фона.
// place — { dx, dy, scale, rotate, half }, если вещь двигали, растягивали, крутили или располовинили
export const toFigureItem = (item, place) => ({
  id: item.id, name: item.name, category: item.category, src: itemPhotoUrl(item.photo), ...PLACE_DEFAULT, ...place,
})

// Вещи снизу вверх. layers — id вещей в порядке слоёв, как их сложили в конструкторе (API.md, Outfit, layers);
// пусто — в обычном порядке: вариант движка
export const inLayers = (items, layers = []) => [...items].sort(layers.length
  ? (a, b) => layers.indexOf(a.id) - layers.indexOf(b.id)
  : (a, b) => layerRank(a) - layerRank(b))

// Положение вещей из ответа бэка (Look.shifts, Outfit.shifts) — по id вещи
export const shiftsById = (shifts = []) =>
  Object.fromEntries(shifts.map(({ item_id: id, ...place }) => [id, { ...PLACE_DEFAULT, ...place }]))

// Вещь сдвинута, растянута, повёрнута или половинка переключена руками — её отправляем в shifts
export const placeChanged = (p) => Boolean(p && (p.dx || p.dy || p.scale !== 1 || p.rotate || p.half != null))

// Половинка (HANDBOOK 8): человек решил сам (half — 'left', 'right' или 'whole') — так и рисуем. Не решал —
// куртка поверх верха или платья лежит левой половиной, остальное целиком. items — снизу вверх
const UNDER_COAT = ['top', 'dress']
export function showHalf(items, index) {
  const item = items[index]
  if (item.half != null) return item.half
  return item.category === 'outerwear' && items.slice(0, index).some((i) => UNDER_COAT.includes(i.category)) ? 'left' : 'whole'
}
