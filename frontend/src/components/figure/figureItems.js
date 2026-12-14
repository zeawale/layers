import { itemPhotoUrl } from '../../api/photos.js'

// На фигуру встают только вещи без фона (cutout_url): фото с фоном закрыло бы фигуру прямоугольником.
// Остальные показываем маленькими плитками рядом (HANDBOOK 8, «Комплект дня на фигуре»)
export const onFigure = (item) => Boolean(item.photo?.cutout_url)

// Вещь для FigureView: рамка зависит от категории, картинка — вещь без фона
export const toFigureItem = (item) => ({ id: item.id, name: item.name, category: item.category, src: itemPhotoUrl(item.photo) })
