import { useEffect, useRef } from 'react'

import { loadPhotoPixels } from '../../api/photos.js'

// Попадание пальцем в саму вещь, а не в прозрачную рамку вокруг неё: у куртки рамка закрывает и брюки.
// Пиксели вещей грузятся заранее; пока не загрузились — считаем попаданием всю рамку
export default function useAlphaHit(srcs, enabled) {
  const pixels = useRef(new Map())

  useEffect(() => {
    if (!enabled) return
    for (const src of srcs) {
      if (pixels.current.has(src)) continue
      pixels.current.set(src, null)
      loadPhotoPixels(src).then((data) => pixels.current.set(src, data)).catch(() => {})
    }
  }, [enabled, srcs.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps

  // Непрозрачен ли пиксель вещи под точкой (x, y — доли рамки от 0 до 1). align — как картинка прижата в рамке
  return function opaqueAt(src, rect, x, y, align) {
    const data = pixels.current.get(src)
    if (!data) return true
    const scale = Math.min(rect.width / data.width, rect.height / data.height)
    const w = data.width * scale
    const h = data.height * scale
    const left = (rect.width - w) / 2
    const top = align.endsWith('bottom') ? rect.height - h : align === 'center' ? (rect.height - h) / 2 : 0
    const px = Math.floor((x * rect.width - left) / scale)
    const py = Math.floor((y * rect.height - top) / scale)
    if (px < 0 || py < 0 || px >= data.width || py >= data.height) return false
    return data.data[(py * data.width + px) * 4 + 3] > 40
  }
}
