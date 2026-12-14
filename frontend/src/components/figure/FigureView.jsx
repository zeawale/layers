import { useId, useRef } from 'react'
import { Box } from '@mui/material'
import { alpha, useTheme } from '@mui/material/styles'

import { hairBottom, hairShapes } from './hair.js'
import { accessoryPlace, bodyShapes, HEAD_Y, measure, slotBox, VIEW_H, VIEW_W } from './shapes.js'
import { showHalf } from './figureItems.js'
import useAlphaHit from './useAlphaHit.js'
import useItemGestures from './useItemGestures.js'

// Фигура по умолчанию — пока человек не настроил свою (API.md, «Фигура»)
export const DEFAULT_FIGURE = { body: 'female', size: 'm', legs: 'normal', hair: 'bob', hair_color: 'brown' }

const pct = (value, whole) => `${(value / whole) * 100}%`
const layer = { position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }
// Шапка и очки лежат поверх причёски, остальное — под прядями
const overHair = (item) => item.category === 'accessory' && ['head', 'eyes'].includes(accessoryPlace(item.name))

// Вещи на фигуре. Снизу вверх: волосы за спиной, силуэт, вещи без фона в порядке слоёв,
// пряди поверх плеч, голова и макушка. figure — из профиля (null — по умолчанию).
// items — [{ id, name, category, src, dx, dy, scale, rotate, half }] снизу вверх (figureItems.js); рамка
// вещи — по категории и фигуре (shapes.js), dx, dy — сдвиг в долях фигуры, scale и rotate — пальцами,
// half — половинка (showHalf). showBody, showHair — скрыть силуэт или причёску.
// onShift(id, { dx, dy, scale, rotate }) — вещи можно двигать, растягивать и крутить (конструктор);
// без него фигура только показывает
export default function FigureView({ figure, items, showBody = true, showHair = true, onShift, sx }) {
  const theme = useTheme()
  const uid = useId().replace(/:/g, '')
  const box = useRef(null)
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

  const { live, handlers } = useItemGestures(box, pick, onShift, Boolean(onShift))

  // Вещь, которую держат пальцами, — на том месте, где она сейчас под пальцами
  const now = items.map((item) => (live?.id === item.id ? { ...item, ...live } : item))
  const placed = now.map((item, index) => ({
    item, slot: slotBox(item.category, f, item.name), half: showHalf(now, index), top: overHair(item),
  }))

  // Какую вещь взяли: сверху вниз первая, у которой под пальцем не прозрачный пиксель.
  // Точку переводим в рамку вещи до поворота и масштаба (они вокруг центра рамки)
  function pick(clientX, clientY) {
    const rect = box.current.getBoundingClientRect()
    const px = clientX - rect.left
    const py = clientY - rect.top
    // В том же порядке, в каком рисуем: шапка и очки — над всем
    for (const p of [...placed.filter((q) => !q.top), ...placed.filter((q) => q.top)].reverse()) {
      const { item, slot } = p
      const w = (slot.width / VIEW_W) * rect.width
      const h = (slot.height / VIEW_H) * rect.height
      const vx = px - ((slot.left / VIEW_W + item.dx) * rect.width + w / 2)
      const vy = py - ((slot.top / VIEW_H + item.dy) * rect.height + h / 2)
      const a = (item.rotate * Math.PI) / 180
      const x = (vx * Math.cos(a) + vy * Math.sin(a)) / item.scale / w + 0.5
      const y = (vy * Math.cos(a) - vx * Math.sin(a)) / item.scale / h + 0.5
      if (x < 0 || y < 0 || x > (p.half ? 0.5 : 1) || y > 1) continue
      if (opaqueAt(item.src, { width: w, height: h }, x, y, slot.align)) {
        return { id: item.id, t: { dx: item.dx, dy: item.dy, scale: item.scale, rotate: item.rotate } }
      }
    }
    return null
  }

  const itemImage = ({ item, slot, half }) => (
    <Box
      key={item.id}
      component="img"
      src={item.src}
      alt={item.name}
      draggable={false}
      sx={{
        position: 'absolute',
        left: `calc(${pct(slot.left, VIEW_W)} + ${item.dx * 100}%)`,
        top: `calc(${pct(slot.top, VIEW_H)} + ${item.dy * 100}%)`,
        width: pct(slot.width, VIEW_W),
        height: pct(slot.height, VIEW_H),
        objectFit: 'contain',
        objectPosition: slot.align,
        clipPath: half ? 'inset(0 50% 0 0)' : 'none',
        transform: item.scale !== 1 || item.rotate ? `rotate(${item.rotate}deg) scale(${item.scale})` : 'none',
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
