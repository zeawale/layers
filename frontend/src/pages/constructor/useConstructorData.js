import { useEffect, useState } from 'react'

import { listItems } from '../../api/items.js'
import { getLook } from '../../api/looks.js'
import { getMe } from '../../api/users.js'
import { inLayers, onFigure } from '../../components/figure/figureItems.js'
import { DEFAULT_FIGURE } from '../../components/figure/options.js'

// Данные конструктора: вещи без фона, фигура и «мой комплект», если открыли его. Фигура — образ открытого
// комплекта; своего образа у него нет или комплект новый — из профиля (HANDBOOK 8).
// day — комплект дня с главного: { itemIds, layers, shifts, figure } (API.md, Outfit).
// onStart(вещи, сдвиги) — с чего начать: вещи «моего комплекта» или комплекта дня со сдвигами, снизу вверх
export default function useConstructorData(lookId, day, onStart) {
  const [wardrobe, setWardrobe] = useState(null)
  const [figure, setFigure] = useState(null)
  const [look, setLook] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    setError('')
    Promise.all([listItems(), getMe(), lookId ? getLook(lookId) : null])
      .then(([items, me, found]) => {
        if (!active) return
        const usable = items.items.filter(onFigure)
        setWardrobe(usable)
        setFigure({ ...DEFAULT_FIGURE, ...((found ?? day)?.figure ?? me.figure) })
        setLook(found)
        // В порядке слоёв, который выбрал человек; у варианта движка своего порядка нет — в обычном
        const start = found
          ? found.items.filter(onFigure)
          : inLayers(usable.filter((item) => day?.itemIds?.includes(item.id)), day?.layers)
        onStart(start, (found ?? day)?.shifts ?? [])
      })
      .catch((err) => active && setError(err.message))
    return () => { active = false }
  }, [attempt, lookId]) // eslint-disable-line react-hooks/exhaustive-deps

  return { wardrobe, figure, setFigure, look, setLook, error, retry: () => setAttempt((n) => n + 1) }
}
