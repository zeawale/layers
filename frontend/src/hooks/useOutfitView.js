import { useState } from 'react'

const KEY = 'layers.outfitView'

// Как показывать комплект: 'figure' — на фигуре, 'tiles' — плитками (HANDBOOK 8, «Комплект дня на фигуре»).
// Настройка экрана, не профиля: запоминаем на этом устройстве, общая для главного и истории
export default function useOutfitView() {
  const [view, setView] = useState(() => (localStorage.getItem(KEY) === 'tiles' ? 'tiles' : 'figure'))
  const change = (next) => {
    localStorage.setItem(KEY, next)
    setView(next)
  }
  return [view, change]
}
