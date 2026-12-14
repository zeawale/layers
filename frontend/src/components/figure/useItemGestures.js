import { useEffect, useRef, useState } from 'react'

const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180
const round = (v, step) => Math.round(v / step) * step
// Пределы из API.md (Look, shifts): сдвиг ±0.5 фигуры, масштаб 0.5–2, поворот ±180°
const limit = (t) => ({ dx: clamp(t.dx, -0.5, 0.5), dy: clamp(t.dy, -0.5, 0.5), scale: clamp(t.scale, 0.5, 2), rotate: wrap(t.rotate) })
const tidy = (t) => {
  const l = limit(t)
  return { dx: round(l.dx, 0.001), dy: round(l.dy, 0.001), scale: round(l.scale, 0.001), rotate: round(l.rotate, 0.1) }
}
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y) || 1
const angle = (a, b) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI

// Жесты над вещами на фигуре: один палец двигает, два — растягивают и крутят (второй палец можно
// поставить куда угодно на фигуре). На компьютере колесо мыши растягивает, колесо с Shift крутит.
// pick(clientX, clientY) → { id, t: { dx, dy, scale, rotate } } — вещь под пальцем или null.
// onChange(id, t) — когда отпустили; enabled — без него жестов нет (фигура только показывает).
// Возвращает live — { id, ...t } вещи, которую держат сейчас, и обработчики для контейнера фигуры
export default function useItemGestures(box, pick, onChange, enabled) {
  const gesture = useRef(null) // { id, pointers: Map(pointerId → {x, y}), start, base, now }
  const [live, setLive] = useState(null)
  const latest = useRef({ pick, onChange })
  latest.current = { pick, onChange }

  // Новый набор пальцев — отсчёт заново от того, где вещь сейчас
  function rebase(g) {
    g.base = g.now
    g.start = [...g.pointers.values()].map((p) => ({ ...p }))
  }

  function follow(g) {
    const rect = box.current.getBoundingClientRect()
    const [a, b] = g.start
    const [p, q] = [...g.pointers.values()]
    if (!b || !q) return { ...g.base, dx: g.base.dx + (p.x - a.x) / rect.width, dy: g.base.dy + (p.y - a.y) / rect.height }
    const m0 = mid(a, b)
    const m1 = mid(p, q)
    return {
      dx: g.base.dx + (m1.x - m0.x) / rect.width,
      dy: g.base.dy + (m1.y - m0.y) / rect.height,
      scale: (g.base.scale * dist(p, q)) / dist(a, b),
      rotate: g.base.rotate + angle(p, q) - angle(a, b),
    }
  }

  function release(event) {
    const g = gesture.current
    if (!g?.pointers.has(event.pointerId)) return
    g.pointers.delete(event.pointerId)
    if (g.pointers.size > 0) return rebase(g)
    gesture.current = null
    setLive(null)
    latest.current.onChange(g.id, tidy(g.now))
  }

  const handlers = {
    onPointerDown(event) {
      const point = { x: event.clientX, y: event.clientY }
      const g = gesture.current
      if (!g) {
        const hit = latest.current.pick(point.x, point.y)
        if (!hit) return
        gesture.current = { id: hit.id, pointers: new Map([[event.pointerId, point]]), now: hit.t }
        rebase(gesture.current)
        setLive({ id: hit.id, ...hit.t })
      } else if (g.pointers.size < 2) {
        g.pointers.set(event.pointerId, point)
        rebase(g)
      } else return
      // Палец могли уже отпустить — тогда захватывать нечего, жест доведёт pointerup
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // ничего
      }
    },
    onPointerMove(event) {
      const g = gesture.current
      if (!g?.pointers.has(event.pointerId)) return
      g.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      g.now = limit(follow(g))
      setLive({ id: g.id, ...g.now })
    },
    onPointerUp: release,
    onPointerCancel: release,
  }

  // Колесо — только над вещью, иначе страница прокручивается как обычно. Слушатель не пассивный:
  // иначе preventDefault не остановит прокрутку
  useEffect(() => {
    const el = box.current
    if (!el || !enabled) return undefined
    function onWheel(event) {
      const hit = latest.current.pick(event.clientX, event.clientY)
      if (!hit) return
      event.preventDefault()
      const delta = event.deltaY || event.deltaX
      const t = event.shiftKey ? { ...hit.t, rotate: hit.t.rotate + delta * 0.2 } : { ...hit.t, scale: hit.t.scale * Math.exp(-delta * 0.0015) }
      latest.current.onChange(hit.id, tidy(t))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [box, enabled])

  return { live, handlers: enabled ? handlers : undefined }
}
