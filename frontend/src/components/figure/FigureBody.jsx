import { memo, useId } from 'react'
import { Box } from '@mui/material'
import { useTheme } from '@mui/material/styles'

import { hairBottom, hairShapes } from './hair.js'
import { bodyShapes, HEAD_Y, measure, VIEW_H, VIEW_W } from './shapes.js'

const VIEW_BOX = `0 0 ${VIEW_W} ${VIEW_H}`
const layer = { position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible', pointerEvents: 'none' }

// Силуэт и причёска. part: 'behind' — то, что под вещами (волосы за спиной, тело), 'front' — пряди поверх плеч.
// figure — все пять полей фигуры. memo: пока вещь двигают пальцем, фигура не перерисовывается
function FigureBody({ figure, part, showBody, showHair }) {
  const theme = useTheme()
  const shade = `hair-shade-${useId().replace(/:/g, '')}`
  const body = bodyShapes(figure)
  const hair = showHair ? hairShapes(figure.hair, figure) : { lines: {} }
  const { skin, line } = theme.palette.figure
  const hairColor = theme.palette.hair[figure.hair_color] ?? theme.palette.hair.brown
  const { white, black } = theme.palette.common
  const head = showBody && <ellipse cx={body.head.cx} cy={body.head.cy} rx={body.head.rx} ry={body.head.ry} fill={skin} stroke={line} />

  // Волосы: заливка цветом, сверху блик у макушки и тень к кончикам, поверх — пряди-штрихи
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

  if (part === 'front' && !hair.back && !hair.front && !hair.braid) return null
  return (
    <Box component="svg" viewBox={VIEW_BOX} aria-hidden sx={layer}>
      <defs>
        <linearGradient id={shade} gradientUnits="userSpaceOnUse" x1="0" y1={HEAD_Y - measure(figure).headRy - 8} x2="0" y2={hairBottom(figure.hair, figure)}>
          <stop offset="0" stopColor={white} stopOpacity="0.05" />
          <stop offset="0.12" stopColor={white} stopOpacity="0.22" />
          <stop offset="0.3" stopColor={white} stopOpacity="0" />
          <stop offset="1" stopColor={black} stopOpacity="0.28" />
        </linearGradient>
      </defs>
      {part === 'behind' ? (
        <>
          {hairPart(hair.behind, hair.lines.behind)}
          {showBody && body.arms.map((d) => <path key={d} d={d} fill={skin} stroke={line} />)}
          {showBody && <path d={body.torso} fill={skin} stroke={line} />}
          {head}
        </>
      ) : (
        <>
          {hairPart(hair.back, hair.lines.back)}
          {/* Голова поверх прядей: пряди лежат по бокам лица, а не на нём */}
          {head}
          {hairPart(hair.braid, hair.lines.braid)}
          {hairPart(hair.front, hair.lines.front)}
          {/* Пробор — тонкая линия цвета кожи по макушке */}
          {hair.part && <path d={[hair.part].flat().join(' ')} fill="none" stroke={skin} strokeWidth="0.9" strokeLinecap="round" />}
        </>
      )}
    </Box>
  )
}

export default memo(FigureBody, (a, b) =>
  a.part === b.part && a.showBody === b.showBody && a.showHair === b.showHair
  && ['body', 'size', 'legs', 'hair', 'hair_color'].every((key) => a.figure[key] === b.figure[key]))
