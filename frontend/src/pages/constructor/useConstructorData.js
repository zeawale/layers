import { useEffect, useState } from 'react'

import { listItems } from '../../api/items.js'
import { getLook } from '../../api/looks.js'
import { getMe } from '../../api/users.js'
import { DEFAULT_FIGURE } from '../../components/figure/FigureView.jsx'
import { onFigure } from '../../components/figure/figureItems.js'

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
        const start = found ? found.items : (startIds ?? []).map((id) => usable.find((i) => i.id === id))
        onStart(start.filter((item) => item && onFigure(item)), found?.shifts ?? [])
      })
      .catch((err) => active && setError(err.message))
    return () => { active = false }
  }, [attempt, lookId]) // eslint-disable-line react-hooks/exhaustive-deps

  return { wardrobe, figure, setFigure, look, setLook, error, retry: () => setAttempt((n) => n + 1) }
}
