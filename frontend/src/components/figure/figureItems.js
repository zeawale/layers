import { itemPhotoUrl } from '../../api/photos.js'

// На фигуру встают только вещи без фона (cutout_url): фото с фоном закрыло бы фигуру прямоугольником.
// Остальные показываем маленькими плитками рядом (HANDBOOK 8, «Комплект дня на фигуре»)
export const onFigure = (item) => Boolean(item.photo?.cutout_url)

// Вещь для FigureView: рамка зависит от категории, картинка — вещь без фона. shift — { dx, dy }, если вещь сдвинули пальцем
export const toFigureItem = (item, shift) => ({
  id: item.id, name: item.name, category: item.category, src: itemPhotoUrl(item.photo), dx: shift?.dx ?? 0, dy: shift?.dy ?? 0,
})

// Сдвиги из ответа бэка (Look.shifts) — по id вещи
export const shiftsById = (shifts = []) => Object.fromEntries(shifts.map((s) => [s.item_id, { dx: s.dx, dy: s.dy }]))
