import { useEffect, useRef } from 'react'

// Лента с прокруткой вбок и без полосы прокрутки: пальцем она листается сама, а мышью нет.
// Хук даёт ленте колесо (крутит вбок, пока есть куда, дальше — страница) и перетаскивание зажатой кнопкой.
// Касания не трогаем: на телефоне всё как было. Возвращает ref для блока ленты
export default function useMouseScroll() {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    let drag = null // { x, left, moved } — пока зажата кнопка мыши

    // Слушатель не пассивный, иначе preventDefault не сработает и вместе с лентой поедет страница.
    // Тачпад и колесо с Shift сами дают сдвиг вбок, Ctrl+колесо — масштаб страницы: их не трогаем
    function onWheel(event) {
      if (event.ctrlKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return
      const before = el.scrollLeft
      // deltaMode 1 — колесо считает строками (Firefox), а не пикселями
      el.scrollLeft += event.deltaMode === 1 ? event.deltaY * 40 : event.deltaY
      if (el.scrollLeft !== before) event.preventDefault()
    }
    function onDown(event) {
      if (event.pointerType !== 'mouse' || event.button !== 0) return
      drag = { x: event.clientX, left: el.scrollLeft, moved: false }
    }
    function onMove(event) {
      if (!drag) return
      // Отпускание могло потеряться (окно сменили с зажатой кнопкой): кнопка уже не нажата — жест кончился
      if (!(event.buttons & 1)) return onUp()
      const dx = event.clientX - drag.x
      // Дрогнувшая при нажатии мышь — ещё нажатие на вещь, а не перетаскивание
      if (!drag.moved && Math.abs(dx) < 6) return
      drag.moved = true
      el.scrollLeft = drag.left - dx
    }
    function onUp() {
      const moved = drag?.moved
      drag = null
      // Нажатие, которым кончилось перетаскивание, вещь не надевает. Снимаем запрет сразу после него
      if (moved) {
        el.addEventListener('click', swallow, { capture: true, once: true })
        setTimeout(() => el.removeEventListener('click', swallow, { capture: true }), 0)
      }
    }
    function swallow(event) {
      event.stopPropagation()
      event.preventDefault()
    }
    // Картинку вещи браузер иначе потащит как файл
    const noDrag = (event) => event.preventDefault()

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('dragstart', noDrag)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('dragstart', noDrag)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [])

  return ref
}
