import { useEffect, useRef, useState } from 'react'

import { drag, handleDrag, nudge, pinch, tidy, topItem, touches, transformOf } from './geometry.js'

// Меньше этого палец просто дрогнул: это нажатие, а не перетаскивание
const MOVE = 4
const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) > MOVE
const pointOf = (event) => ({ x: event.clientX, y: event.clientY })

// Жесты сцены конструктора. Нажатие выбирает вещь, палец двигает ту, на которой стоит, два пальца в любом месте
// сцены растягивают и крутят выбранную. На компьютере — ещё колесо: размер, с Shift — поворот.
// stage, figure — ref сцены и рамки фигуры, placed — вещи с местом (usePlaced), selected — id выбранной или null.
// onSelect(id | null), onRaise(id) — вещь начали двигать, она встаёт поверх остальных,
// onChange(id, { dx, dy, scale, rotate }) — когда отпустили.
// Возвращает live — { id, dx, dy, scale, rotate } вещи, которую держат, обработчики сцены и ручки на углу вещи
export default function useItemGestures({ stage, figure, placed, selected, onSelect, onRaise, onChange }) {
  // { pointers: Map(pointerId → точка), start: точки в начале, from: вещь в начале, tap, handle, moving, now }
  const gesture = useRef(null)
  const [live, setLive] = useState(null)
  const latest = useRef(null)
  latest.current = { placed, selected, onSelect, onRaise, onChange }

  const rect = () => figure.current.getBoundingClientRect()
  const find = (id) => latest.current.placed.find((p) => p.item.id === id) ?? null

  // Отсчёт заново: сменился набор пальцев или вещь только что взяли
  function rebase(g) {
    if (g.now) g.from = { ...g.from, item: { ...g.from.item, ...g.now } }
    g.start = [...g.pointers.values()]
  }

  function take(g, p) {
    g.from = p
    g.now = transformOf(p.item)
    g.moving = true
    rebase(g)
    latest.current.onSelect(p.item.id)
    latest.current.onRaise(p.item.id)
    setLive({ id: p.item.id, ...g.now })
  }

  function begin(event, extra) {
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const point = pointOf(event)
    gesture.current = { pointers: new Map([[event.pointerId, point]]), start: [point], moving: false, now: null, ...extra(point) }
    capture(event)
  }

  // Захват держит палец, даже если он вышел за сцену. Его могли уже отпустить — тогда захватывать нечего
  function capture(event) {
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // ничего
    }
  }

  function onPointerDown(event) {
    const g = gesture.current
    if (!g) {
      return begin(event, (point) => {
        const top = topItem(latest.current.placed, rect(), point)
        // Выбранную вещь можно тянуть и там, где её закрывает другая
        const chosen = find(latest.current.selected)
        return { tap: top?.item.id ?? null, from: chosen && touches(chosen, rect(), point) ? chosen : top }
      })
    }
    if (g.handle || g.pointers.size !== 1) return undefined
    const [first] = g.pointers.values()
    const second = pointOf(event)
    g.pointers.set(event.pointerId, second)
    capture(event)
    g.tap = undefined
    if (g.moving) return rebase(g)
    // Оба пальца на одной вещи — её и растягиваем. Иначе — выбранную, а без неё ту, что под пальцами или между ними
    const top = (point) => topItem(latest.current.placed, rect(), point)
    const [a, b] = [top(first), top(second)]
    const target = (a && a === b ? a : null) ?? find(latest.current.selected) ?? a ?? b ?? top({ x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 })
    return target && take(g, target)
  }

  function onPointerMove(event) {
    const g = gesture.current
    if (!g?.pointers.has(event.pointerId)) return
    g.pointers.set(event.pointerId, pointOf(event))
    const now = [...g.pointers.values()]
    if (!g.moving) {
      if (g.from && far(now[0], g.start[0])) take(g, g.from)
      else if (far(now[0], g.start[0])) g.tap = undefined
      return
    }
    if (now.length === 2) g.now = pinch(g.from, rect(), g.start, now)
    else g.now = (g.handle ? handleDrag : drag)(g.from, rect(), g.start[0], now[0])
    setLive({ id: g.from.item.id, ...g.now })
  }

  function release(event) {
    const g = gesture.current
    if (!g?.pointers.delete(event.pointerId)) return
    if (g.pointers.size > 0) {
      if (g.moving) rebase(g)
      return
    }
    gesture.current = null
    if (g.moving) {
      setLive(null)
      latest.current.onChange(g.from.item.id, tidy(g.now))
    } else if (event.type === 'pointerup' && g.tap !== undefined) latest.current.onSelect(g.tap)
  }

  // Ручка на углу выбранной вещи: событие до сцены не доходит, дальше палец ведут обработчики сцены.
  // Ручку не нажимают, а тянут, поэтому ждать MOVE не нужно
  function onHandleDown(event) {
    event.stopPropagation()
    const p = find(latest.current.selected)
    if (gesture.current || !p) return
    begin(event, () => ({ handle: true }))
    if (gesture.current) take(gesture.current, p)
  }

  // Слушатели не пассивные, иначе preventDefault не сработает. gesturestart — масштаб страницы двумя пальцами
  // в Safari: один палец попал мимо сцены — и вместо вещи растёт весь экран
  useEffect(() => {
    const el = stage.current
    function onWheel(event) {
      const p = topItem(latest.current.placed, rect(), pointOf(event)) ?? find(latest.current.selected)
      if (!p) return
      event.preventDefault()
      const delta = event.deltaY || event.deltaX
      latest.current.onSelect(p.item.id)
      latest.current.onRaise(p.item.id)
      latest.current.onChange(p.item.id, nudge(p, rect(), event.shiftKey ? { rotate: delta * 0.1 } : { scale: Math.exp(-delta * 0.0015) }))
    }
    const stop = (event) => event.preventDefault()
    el.addEventListener('wheel', onWheel, { passive: false })
    document.addEventListener('gesturestart', stop, { passive: false })
    return () => {
      el.removeEventListener('wheel', onWheel)
      document.removeEventListener('gesturestart', stop)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handlers = {
    onPointerDown,
    onPointerMove,
    onPointerUp: release,
    onPointerCancel: release,
    // Захват перешёл к сцене от элемента под пальцем — это не конец жеста, конец — когда его потеряла сама сцена
    onLostPointerCapture: (event) => event.target === event.currentTarget && release(event),
  }
  return { live, handlers, onHandleDown }
}
