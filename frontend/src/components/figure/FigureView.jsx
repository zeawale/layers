import { useId, useRef, useState } from 'react'
import { Box } from '@mui/material'
import { alpha, useTheme } from '@mui/material/styles'

import { hairBottom, hairShapes } from './hair.js'
import { accessoryPlace, bodyShapes, HEAD_Y, measure, slotBox, VIEW_H, VIEW_W } from './shapes.js'
import useAlphaHit from './useAlphaHit.js'

// Фигура по умолчанию — пока человек не настроил свою (API.md, «Фигура»)
export const DEFAULT_FIGURE = { body: 'female', size: 'm', legs: 'normal', hair: 'bob', hair_color: 'brown' }

const pct = (value, whole) => `${(value / whole) * 100}%`
const layer = { position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }
const clamp = (v) => Math.max(-0.5, Math.min(0.5, v))

// Куртка поверх верха или платья лежит половиной: слева куртка, справа видно, что под ней (HANDBOOK 8).
// Сдвинутая пальцем — целиком
const UNDER_COAT = ['top', 'dress']
const isHalf = (items, index) =>
  items[index].category === 'outerwear' && items.slice(0, index).some((i) => UNDER_COAT.includes(i.category))
// Шапка и очки лежат поверх причёски, остальное — под прядями
const overHair = (item) => item.category === 'accessory' && ['head', 'eyes'].includes(accessoryPlace(item.name))

// Вещи на фигуре. Снизу вверх: волосы за спиной, силуэт, вещи без фона в порядке слоёв,
// пряди поверх плеч, голова и макушка. figure — из профиля (null — по умолчанию).
// items — [{ id, name, category, src, dx, dy }] снизу вверх; рамка вещи — по категории и фигуре (shapes.js),
// dx, dy — сдвиг пальцем в долях фигуры. showBody, showHair — скрыть силуэт или причёску.
// onShift(id, dx, dy) — вещи можно двигать пальцем (конструктор); без него фигура только показывает
export default function FigureView({ figure, items, showBody = true, showHair = true, onShift, sx }) {
  const theme = useTheme()
  const uid = useId().replace(/:/g, '')
  const box = useRef(null)
  const drag = useRef(null)
  const [live, setLive] = useState(null) // { id, dx, dy } — вещь, которую тянут сейчас
  const opaqueAt = useAlphaHit(items.map((i) => i.src), Boolean(onShift))

  const f = { ...DEFAULT_FIGURE, ...figure }
  const body = bodyShapes(f)
  const hair = showHair ? hairShapes(f.hair, f) : { lines: {} }
  const { skin, line } = theme.palette.figure
  const hairColor = theme.palette.hair[f.hair_color] ?? theme.palette.hair.brown
  const { white, black } = theme.palette.common
  const head = <ellipse cx={body.head.cx} cy={body.head.cy} rx={body.head.rx} ry={body.head.ry} fill={skin} stroke={line} />
  const viewBox = `0 0 ${VIEW_W} ${VIEW_H}`
  const top = HEAD_Y - measure(f).headRy - 8

  // Волосы: заливка цветом, сверху блик у макушки и тень к кончикам, поверх — пряди-штрихи
  const shade = `hair-shade-${uid}`
  const hairDefs = (
    <defs>
      <linearGradient id={shade} gradientUnits="userSpaceOnUse" x1="0" y1={top} x2="0" y2={hairBottom(f.hair, f)}>
        <stop offset="0" stopColor={white} stopOpacity="0.05" />
        <stop offset="0.12" stopColor={white} stopOpacity="0.22" />
        <stop offset="0.3" stopColor={white} stopOpacity="0" />
        <stop offset="1" stopColor={black} stopOpacity="0.28" />
      </linearGradient>
    </defs>
  )
  const hairPart = (d, lines) => d && (
    <g>
      {[d].flat().map((p) => (
        <g key={p}>
          <path d={p} fill={hairColor} />
          <path d={p} fill={`url(#${shade})`} />
        </g>
      ))}
      {lines && <path d={lines} fill="none" stroke={black} strokeOpacity="0.22" strokeWidth="0.6" strokeLinecap="round" />}
      {lines && <path d={lines} fill="none" stroke={white} strokeOpacity="0.12" strokeWidth="0.4" strokeLinecap="round" transform="translate(0.8 0)" />}
    </g>
  )

  const placed = items.map((item, index) => {
    const slot = slotBox(item.category, f, item.name)
    const shift = live?.id === item.id ? live : item
    const dx = shift.dx ?? 0
    const dy = shift.dy ?? 0
    // Отодвинутую пальцем куртку показываем целиком: её положение выбрал человек
    return { item, slot, half: isHalf(items, index) && !dx && !dy, top: overHair(item), dx, dy }
  })

  // Какую вещь взяли: сверху вниз первая, у которой под пальцем не прозрачный пиксель
  function pick(event) {
    const rect = box.current.getBoundingClientRect()
    const fx = (event.clientX - rect.left) / rect.width
    const fy = (event.clientY - rect.top) / rect.height
    // В том же порядке, в каком рисуем: шапка и очки — над всем
    for (const p of [...placed.filter((q) => !q.top), ...placed.filter((q) => q.top)].reverse()) {
      const left = p.slot.left / VIEW_W + p.dx
      const topF = p.slot.top / VIEW_H + p.dy
      const w = p.slot.width / VIEW_W
      const h = p.slot.height / VIEW_H
      const x = (fx - left) / w
      const y = (fy - topF) / h
      if (x < 0 || y < 0 || x > (p.half ? 0.5 : 1) || y > 1) continue
      if (opaqueAt(p.item.src, { width: w * rect.width, height: h * rect.height }, x, y, p.slot.align)) return { p, rect }
    }
    return null
  }

  const handlers = onShift && {
    onPointerDown(event) {
      const hit = pick(event)
      if (!hit) return
      event.currentTarget.setPointerCapture(event.pointerId)
      drag.current = { id: hit.p.item.id, x: event.clientX, y: event.clientY, dx: hit.p.dx, dy: hit.p.dy, rect: hit.rect }
      setLive({ id: hit.p.item.id, dx: hit.p.dx, dy: hit.p.dy })
    },
    onPointerMove(event) {
      const d = drag.current
      if (!d) return
      setLive({ id: d.id, dx: clamp(d.dx + (event.clientX - d.x) / d.rect.width), dy: clamp(d.dy + (event.clientY - d.y) / d.rect.height) })
    },
    onPointerUp() {
      const d = drag.current
      drag.current = null
      if (d && live) onShift(d.id, Math.round(live.dx * 1000) / 1000, Math.round(live.dy * 1000) / 1000)
      setLive(null)
    },
    onPointerCancel() {
      drag.current = null
      setLive(null)
    },
  }

  const itemImage = ({ item, slot, half, dx, dy }) => (
    <Box
      key={item.id}
      component="img"
      src={item.src}
      alt={item.name}
      draggable={false}
      sx={{
        position: 'absolute',
        left: `calc(${pct(slot.left, VIEW_W)} + ${dx * 100}%)`,
        top: `calc(${pct(slot.top, VIEW_H)} + ${dy * 100}%)`,
        width: pct(slot.width, VIEW_W),
        height: pct(slot.height, VIEW_H),
        objectFit: 'contain',
        objectPosition: slot.align,
        clipPath: half ? 'inset(0 50% 0 0)' : 'none',
        pointerEvents: 'none',
        filter: live?.id === item.id ? `drop-shadow(0 6px 10px ${alpha(black, 0.25)})` : 'none',
      }}
    />
  )

  return (
    <Box
      ref={box}
      {...handlers}
      sx={{ position: 'relative', aspectRatio: `${VIEW_W} / ${VIEW_H}`, ...(onShift && { touchAction: 'none', userSelect: 'none' }), ...sx }}
    >
      <Box component="svg" viewBox={viewBox} aria-hidden sx={layer}>
        {hairDefs}
        {hairPart(hair.behind, hair.lines.behind)}
        {showBody && (
          <>
            {body.arms.map((d) => <path key={d} d={d} fill={skin} stroke={line} />)}
            <path d={body.torso} fill={skin} stroke={line} />
            {head}
          </>
        )}
      </Box>

      {placed.filter((p) => !p.top).map(itemImage)}

      {(hair.back || hair.front || hair.braid) && (
        <Box component="svg" viewBox={viewBox} aria-hidden sx={{ ...layer, pointerEvents: 'none' }}>
          {hairPart(hair.back, hair.lines.back)}
          {/* Голова поверх прядей: пряди лежат по бокам лица, а не на нём */}
          {showBody && head}
          {hairPart(hair.braid, hair.lines.braid)}
          {hairPart(hair.front, hair.lines.front)}
          {/* Пробор — тонкая линия цвета кожи по макушке */}
          {hair.part && <path d={[hair.part].flat().join(' ')} fill="none" stroke={skin} strokeWidth="0.9" strokeLinecap="round" />}
        </Box>
      )}

      {placed.filter((p) => p.top).map(itemImage)}
    </Box>
  )
}
