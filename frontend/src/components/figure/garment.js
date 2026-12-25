import { useEffect, useState } from 'react'

import { loadPhotoPixels } from '../../api/photos.js'

// Силуэт вещи по её картинке без фона: где плечи, талия и середина. По нему вещь садится на фигуру (shapes.js),
// и по нему же палец попадает в саму вещь, а не в прозрачные углы вокруг неё.
// Меряем уменьшенную копию: точности хватает, а память телефона не забивается
const SIDE = 160
const OPAQUE = 100
const shapes = new Map() // src → силуэт; null — картинка не загрузилась
const loading = new Map() // src → запрос: одна вещь на нескольких фигурах меряется один раз

const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]

// Всё в долях: x, axis и ширины — от ширины картинки, y — от высоты
export function garmentShape({ data, width, height }) {
  const rows = []
  for (let y = 0; y < height; y++) {
    let first = -1
    let last = -1
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] <= OPAQUE) continue
      if (first < 0) first = x
      last = x
    }
    rows.push(first < 0 ? null : { mid: (first + last + 1) / 2, width: last - first + 1 })
  }
  const top = rows.findIndex(Boolean)
  if (top < 0) return null
  const bottom = rows.length - 1 - [...rows].reverse().findIndex(Boolean)
  const full = Math.max(...rows.map((r) => r?.width ?? 0))
  const slice = (from, to) => rows.slice(Math.round(from), Math.max(Math.round(from) + 1, Math.round(to))).filter(Boolean)

  // Плечи: ширина чуть ниже ворота, где вещь уже легла на вешалку. Отступ — от ширины вещи, а не от длины:
  // у платья и топа плечи на одной глубине
  const chest = median(slice(top + full * 0.16, top + full * 0.26).map((r) => r.width))
  const shoulder = rows.findIndex((r) => r && r.width >= chest * 0.72)
  // Талия: пояс брюк и юбок — у самого верха
  const waist = median(slice(top + (bottom - top) * 0.02, top + (bottom - top) * 0.07).map((r) => r.width))
  const axis = median(slice(top, top + Math.min(bottom - top, full * 0.6)).map((r) => r.mid))

  const alpha = new Uint8Array(width * height)
  for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3] > OPAQUE / 2 ? 1 : 0
  return {
    ratio: width / height,
    axis: axis / width,
    top: top / height,
    bottom: (bottom + 1) / height,
    chest: chest / width,
    shoulder: shoulder / height,
    waist: waist / width,
    // Есть ли вещь в точке картинки (x, y от 0 до 1)
    has: (x, y) => x >= 0 && y >= 0 && x < 1 && y < 1 && alpha[Math.floor(y * height) * width + Math.floor(x * width)] === 1,
  }
}

function measured(src) {
  if (!loading.has(src)) {
    loading.set(src, loadPhotoPixels(src, SIDE)
      .then((pixels) => shapes.set(src, garmentShape(pixels)))
      .catch(() => shapes.set(src, null))
      .finally(() => loading.delete(src)))
  }
  return loading.get(src)
}

// Силуэты картинок: Map(src → силуэт | null). Пока картинка меряется, её в ответе нет
export default function useGarments(srcs) {
  const [, update] = useState(0)
  const key = srcs.join('|')
  useEffect(() => {
    let active = true
    srcs.filter((src) => src && !shapes.has(src)).forEach((src) => {
      measured(src).then(() => active && update((n) => n + 1))
    })
    return () => { active = false }
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  return shapes
}
