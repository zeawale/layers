import { Box } from '@mui/material'

import FigureView from './figure/FigureView.jsx'
import { onFigure, toFigureItem } from './figure/figureItems.js'
import { LAYER_ORDER } from './figure/shapes.js'
import OutfitGrid from './OutfitGrid.jsx'

const rank = (item) => (LAYER_ORDER.includes(item.category) ? LAYER_ORDER.indexOf(item.category) : LAYER_ORDER.length)

// Комплект на фигуре: вещи без фона — на фигуре в обычном порядке слоёв, остальные и недостающие —
// маленькими плитками под ней. Ни одной вещи без фона — просто плитки, пустая фигура ничего не скажет
export default function OutfitOnFigure({ figure, items, missing = [], label }) {
  const worn = items.filter(onFigure).sort((a, b) => rank(a) - rank(b))
  const rest = items.filter((item) => !onFigure(item))
  if (!worn.length) return <OutfitGrid items={items} missing={missing} label={label} />
  return (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <FigureView figure={figure} items={worn.map(toFigureItem)} sx={{ height: 380 }} />
      </Box>
      {(rest.length > 0 || missing.length > 0) && (
        <Box sx={{ mt: 1.5 }}>
          <OutfitGrid items={rest} missing={missing} label={label} compact />
        </Box>
      )}
    </>
  )
}
