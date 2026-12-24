import { useState } from 'react'

import { placeChanged, shiftsById, showHalf, toFigureItem } from '../../components/figure/figureItems.js'

// Как вещи конструктора лежат на фигуре: сдвиг, масштаб, поворот, половинка (API.md, Look, shifts).
// layers — вещи снизу вверх. items — вещи для FigureView, halves — что видно от каждой: 'left', 'right' или 'whole',
// changed — что отправить в shifts, place(id, patch) — поменять, reset(shifts из бэка) — начать заново
export default function usePlacement(layers) {
  const [placed, setPlaced] = useState({})
  const items = layers.map((item) => toFigureItem(item, placed[item.id]))
  return {
    items,
    halves: items.map((_, i) => showHalf(items, i)),
    // Только вещи, что сейчас на фигуре, и только изменённые
    changed: items.filter(placeChanged).map(({ id, dx, dy, scale, rotate, half }) => ({ item_id: id, dx, dy, scale, rotate, half })),
    place: (id, patch) => setPlaced((p) => ({ ...p, [id]: { ...p[id], ...patch } })),
    reset: (saved) => setPlaced(shiftsById(saved)),
  }
}
