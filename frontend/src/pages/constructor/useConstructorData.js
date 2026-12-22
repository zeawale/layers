import { useEffect, useState } from 'react'

import { listItems } from '../../api/items.js'
import { getLook } from '../../api/looks.js'
import { getMe } from '../../api/users.js'
import { onFigure } from '../../components/figure/figureItems.js'
import { DEFAULT_FIGURE } from '../../components/figure/options.js'
import { layerRank } from '../../components/figure/shapes.js'

// Данные конструктора: вещи без фона, фигура из профиля и «мой комплект», если открыли его.
// onStart(вещи, сдвиги) — с чего начать: вещи комплекта со сдвигами или переданные id (комплект дня), снизу вверх
export default function useConstructorData(lookId, startIds, onStart) {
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
        setFigure({ ...DEFAULT_FIGURE, ...me.figure })
        setLook(found)
        // «Мой комплект» — в порядке слоёв, который выбрал человек, комплект дня — в обычном
        const start = found
          ? found.items.filter(onFigure)
          : usable.filter((item) => startIds?.includes(item.id)).sort((a, b) => layerRank(a) - layerRank(b))
        onStart(start, found?.shifts ?? [])
      })
      .catch((err) => active && setError(err.message))
    return () => { active = false }
  }, [attempt, lookId]) // eslint-disable-line react-hooks/exhaustive-deps

  return { wardrobe, figure, setFigure, look, setLook, error, retry: () => setAttempt((n) => n + 1) }
}
