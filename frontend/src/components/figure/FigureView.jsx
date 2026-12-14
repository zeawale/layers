import { Box } from '@mui/material'
import { useTheme } from '@mui/material/styles'

import { bodyShapes, hairShapes, slotBox, VIEW_H, VIEW_W } from './shapes.js'

// Фигура по умолчанию — пока человек не настроил свою (API.md, «Фигура»)
export const DEFAULT_FIGURE = { body: 'female', size: 'm', legs: 'normal', hair: 'bob', hair_color: 'brown' }

const pct = (value, whole) => `${(value / whole) * 100}%`
const layer = { position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }

// Вещи на фигуре. Снизу вверх: волосы за спиной, силуэт, вещи без фона в порядке слоёв,
// пряди поверх плеч, голова и чёлка. figure — из профиля (null — по умолчанию).
// items — [{ id, name, category, src }] снизу вверх; рамка вещи зависит от категории и фигуры (shapes.js).
// showBody, showHair — скрыть силуэт или причёску (настройка экрана конструктора)
export default function FigureView({ figure, items, showBody = true, showHair = true, sx }) {
  const theme = useTheme()
  const f = { ...DEFAULT_FIGURE, ...figure }
  const body = bodyShapes(f)
  const hair = showHair ? hairShapes(f.hair, f) : {}
  const { skin, line } = theme.palette.figure
  const hairColor = theme.palette.hair[f.hair_color] ?? theme.palette.hair.brown
  const head = <ellipse cx={body.head.cx} cy={body.head.cy} rx={body.head.rx} ry={body.head.ry} fill={skin} stroke={line} />
  const viewBox = `0 0 ${VIEW_W} ${VIEW_H}`

  return (
    <Box sx={{ position: 'relative', aspectRatio: `${VIEW_W} / ${VIEW_H}`, ...sx }}>
      <Box component="svg" viewBox={viewBox} aria-hidden sx={layer}>
        {hair.behind && <path d={hair.behind} fill={hairColor} />}
        {showBody && (
          <>
            {body.arms.map((d) => <path key={d} d={d} fill={skin} stroke={line} />)}
            <path d={body.torso} fill={skin} stroke={line} />
            {head}
          </>
        )}
      </Box>

      {items.map((item) => {
        const box = slotBox(item.category, f)
        return (
          <Box
            key={item.id}
            component="img"
            src={item.src}
            alt={item.name}
            sx={{
              position: 'absolute',
              left: pct(box.left, VIEW_W),
              top: pct(box.top, VIEW_H),
              width: pct(box.width, VIEW_W),
              height: pct(box.height, VIEW_H),
              objectFit: 'contain',
              objectPosition: 'center top',
            }}
          />
        )
      })}

      {(hair.back || hair.front || hair.braid) && (
        <Box component="svg" viewBox={viewBox} aria-hidden sx={{ ...layer, pointerEvents: 'none' }}>
          {hair.back && <path d={hair.back} fill={hairColor} />}
          {/* Голова поверх прядей: пряди лежат по бокам лица, а не на нём */}
          {showBody && head}
          {hair.braid && <path d={hair.braid} fill={hairColor} />}
          {hair.front && <path d={hair.front} fill={hairColor} />}
        </Box>
      )}
    </Box>
  )
}
