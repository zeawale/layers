import { useEffect, useRef, useState } from 'react'

const UNDO_MAX = 20
// Больше — бэк не примет (API.md, PUT /photos/{id}/cutout)
const MAX_SIDE = 2048

// Ластик фона на холсте. pixels — ImageData вещи (вещь без фона или фото, если модель вещь потеряла).
// mode 'erase' стирает, 'restore' возвращает исходные пиксели под кистью. size — диаметр кисти в точках экрана.
// Каждый мазок и replace можно отменить; changed — есть что сохранять
export default function useEraser(pixels) {
  const canvas = useRef(null)
  const original = useRef(null)
  const stroke = useRef(null)
  const [undo, setUndo] = useState([])
  const [mode, setMode] = useState('erase')
  const [size, setSize] = useState(28)

  // Картинка на холст, её копия — для «Вернуть»
  function draw(pixels) {
    const k = Math.min(1, MAX_SIDE / Math.max(pixels.width, pixels.height))
    const source = document.createElement('canvas')
    source.width = pixels.width
    source.height = pixels.height
    source.getContext('2d').putImageData(pixels, 0, 0)
    const c = canvas.current
    c.width = Math.round(pixels.width * k)
    c.height = Math.round(pixels.height * k)
    const ctx = c.getContext('2d')
    ctx.drawImage(source, 0, 0, c.width, c.height)
    const keep = document.createElement('canvas')
    keep.width = c.width
    keep.height = c.height
    keep.getContext('2d').drawImage(c, 0, 0)
    original.current = keep
  }

  useEffect(() => {
    if (!pixels || !canvas.current) return
    draw(pixels)
    setUndo([])
  }, [pixels])

  // Что было до шага: и холст, и исходник — после replace они другого размера
  function remember() {
    const c = canvas.current
    const step = { image: c.getContext('2d').getImageData(0, 0, c.width, c.height), original: original.current }
    setUndo((list) => [...list.slice(-(UNDO_MAX - 1)), step])
  }

  // Другая картинка вместо этой — вещь вырезали заново. Шаг отменяется, как мазок
  function replace(next) {
    remember()
    draw(next)
  }

  // Кружок кисти в точке (x, y) холста
  function stamp(x, y, r) {
    const ctx = canvas.current.getContext('2d')
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    if (mode === 'erase') {
      ctx.globalCompositeOperation = 'destination-out'
      ctx.fill()
    } else {
      ctx.clip()
      ctx.clearRect(x - r, y - r, r * 2, r * 2)
      ctx.drawImage(original.current, 0, 0)
    }
    ctx.restore()
  }

  function point(event) {
    const rect = canvas.current.getBoundingClientRect()
    const scale = canvas.current.width / rect.width
    return { x: (event.clientX - rect.left) * scale, y: (event.clientY - rect.top) * scale, r: (size / 2) * scale }
  }

  const handlers = {
    onPointerDown(event) {
      event.currentTarget.setPointerCapture(event.pointerId)
      remember()
      const p = point(event)
      stamp(p.x, p.y, p.r)
      stroke.current = p
    },
    onPointerMove(event) {
      const last = stroke.current
      if (!last) return
      const p = point(event)
      // Между событиями палец уходит далеко — ставим кружки по отрезку, чтобы мазок был сплошным
      const steps = Math.max(1, Math.ceil(Math.hypot(p.x - last.x, p.y - last.y) / (p.r / 2)))
      for (let i = 1; i <= steps; i++) stamp(last.x + ((p.x - last.x) * i) / steps, last.y + ((p.y - last.y) * i) / steps, p.r)
      stroke.current = p
    },
    onPointerUp() { stroke.current = null },
    onPointerCancel() { stroke.current = null },
  }

  function undoLast() {
    const step = undo[undo.length - 1]
    if (!step) return
    const c = canvas.current
    c.width = step.image.width
    c.height = step.image.height
    c.getContext('2d').putImageData(step.image, 0, 0)
    original.current = step.original
    setUndo((list) => list.slice(0, -1))
  }

  const toBlob = () => new Promise((resolve) => canvas.current.toBlob(resolve, 'image/png'))

  return { canvas, handlers, mode, setMode, size, setSize, replace, undoLast, canUndo: undo.length > 0, changed: undo.length > 0, toBlob }
}
