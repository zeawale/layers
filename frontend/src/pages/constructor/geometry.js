import { VIEW_H, VIEW_W } from '../../components/figure/shapes.js'

// Геометрия вещей под пальцами. Точки — в пикселях экрана, rect — рамка фигуры на экране,
// p — вещь с местом из usePlaced. Поворот и масштаб — вокруг середины картинки (API.md, Look, shifts)

const clamp = (v, min, max) => Math.max(min, Math.min(max, v))
const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180
const round = (v, step) => Math.round(v / step) * step
const rad = (deg) => (deg * Math.PI) / 180
const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y)
const angle = (a, b) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const spin = (v, deg) => ({ x: v.x * Math.cos(rad(deg)) - v.y * Math.sin(rad(deg)), y: v.x * Math.sin(rad(deg)) + v.y * Math.cos(rad(deg)) })

// Пальцы редко стоят ровно: пока повернули меньше DEAD градусов, вещь только растягивается.
// Рядом с 0, 90 и 180 поворот прилипает — ровно поставить легко
const DEAD = 8
const SNAP = 4
// Ближе этого пальцы не считаем: иначе от дрожания вещь скачет в размере
const MIN_PINCH = 32

export const transformOf = ({ dx, dy, scale, rotate }) => ({ dx, dy, scale, rotate })

// Пределы из API.md: сдвиг ±0.5 фигуры, масштаб 0.5–2, поворот ±180°
export const limit = (t) => ({ dx: clamp(t.dx, -0.5, 0.5), dy: clamp(t.dy, -0.5, 0.5), scale: clamp(t.scale, 0.5, 2), rotate: wrap(t.rotate) })
export const tidy = (t) => {
  const l = limit(t)
  return { dx: round(l.dx, 0.001), dy: round(l.dy, 0.001), scale: round(l.scale, 0.001), rotate: round(l.rotate, 0.1) }
}

function centre({ box, item }, rect) {
  return {
    x: rect.left + ((box.left + box.width / 2) / VIEW_W + item.dx) * rect.width,
    y: rect.top + ((box.top + box.height / 2) / VIEW_H + item.dy) * rect.height,
  }
}

// Видимая часть вещи: середина, размеры и поворот. У половинки — только левая часть картинки
export function visibleFrame(p, rect) {
  const k = (rect.width / VIEW_W) * p.item.scale
  const part = p.half ? p.axis : 1
  const c = centre(p, rect)
  const shift = spin({ x: ((part - 1) / 2) * p.box.width * k, y: 0 }, p.item.rotate)
  return { x: c.x + shift.x, y: c.y + shift.y, width: p.box.width * part * k, height: p.box.height * k, rotate: p.item.rotate }
}

// Попал ли палец в саму вещь, а не в прозрачный угол её картинки
function covers(p, rect, point) {
  const c = centre(p, rect)
  const k = (rect.width / VIEW_W) * p.item.scale
  const v = spin({ x: point.x - c.x, y: point.y - c.y }, -p.item.rotate)
  const x = v.x / (p.box.width * k) + 0.5
  const y = v.y / (p.box.height * k) + 0.5
  if (x < 0 || y < 0 || x > (p.half ? p.axis : 1) || y > 1) return false
  return p.shape ? p.shape.has(x, y) : true
}

// Подушечка пальца шире точки: мимо — ищем рядом, сначала ближе, потом дальше
const NEAR = [6, 12].map((r) => [0, 45, 90, 135, 180, 225, 270, 315].map((deg) => spin({ x: r, y: 0 }, deg)))
export const touches = (p, rect, point) =>
  covers(p, rect, point) || NEAR.some((ring) => ring.some((d) => covers(p, rect, { x: point.x + d.x, y: point.y + d.y })))

// Верхняя вещь под пальцем или null. placed — снизу вверх, шапка и очки (top) — над всеми
export function topItem(placed, rect, point) {
  const order = [...placed.filter((p) => !p.top), ...placed.filter((p) => p.top)].reverse()
  const rings = [[{ x: 0, y: 0 }], ...NEAR]
  for (const ring of rings) {
    const found = order.find((p) => ring.some((d) => covers(p, rect, { x: point.x + d.x, y: point.y + d.y })))
    if (found) return found
  }
  return null
}

function turned(base, delta) {
  const free = Math.abs(delta) < DEAD ? 0 : delta - Math.sign(delta) * DEAD
  const result = wrap(base + free)
  const straight = Math.round(result / 90) * 90
  return Math.abs(result - straight) < SNAP ? wrap(straight) : result
}

// Точка from вещи p переезжает в to, вокруг неё — новые масштаб и поворот. Итог — где теперь вещь
function around(p, rect, from, to, scale, rotate) {
  const t = p.item
  const next = clamp(scale, 0.5, 2)
  const c = centre(p, rect)
  const v = spin({ x: c.x - from.x, y: c.y - from.y }, rotate - t.rotate)
  const k = next / t.scale
  return limit({
    scale: next,
    rotate,
    dx: t.dx + (to.x + v.x * k - c.x) / rect.width,
    dy: t.dy + (to.y + v.y * k - c.y) / rect.height,
  })
}

export const drag = (p, rect, a, b) =>
  limit({ ...transformOf(p.item), dx: p.item.dx + (b.x - a.x) / rect.width, dy: p.item.dy + (b.y - a.y) / rect.height })

// Два пальца: были в a и b, стали в c и d. То, что было между пальцами, между ними и остаётся
export function pinch(p, rect, [a, b], [c, d]) {
  const k = Math.max(dist(c, d), MIN_PINCH) / Math.max(dist(a, b), MIN_PINCH)
  return around(p, rect, mid(a, b), mid(c, d), p.item.scale * k, turned(p.item.rotate, wrap(angle(c, d) - angle(a, b))))
}

// Ручка на углу: один палец тянет её от a к b, вещь растёт и крутится вокруг своей видимой середины
export function handleDrag(p, rect, a, b) {
  const pivot = visibleFrame(p, rect)
  const k = dist(pivot, b) / Math.max(dist(pivot, a), 1)
  return around(p, rect, pivot, pivot, p.item.scale * k, turned(p.item.rotate, wrap(angle(pivot, b) - angle(pivot, a))))
}

// Кнопки и колесо мыши: во столько-то раз больше и на столько-то градусов
export function nudge(p, rect, { scale = 1, rotate = 0 }) {
  const pivot = visibleFrame(p, rect)
  return tidy(around(p, rect, pivot, pivot, p.item.scale * scale, p.item.rotate + rotate))
}
