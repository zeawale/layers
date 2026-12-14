import { Box, Typography } from '@mui/material'

import FigureView from './figure/FigureView.jsx'
import { onFigure, toFigureItem } from './figure/figureItems.js'
import { LAYER_ORDER } from './figure/shapes.js'
import OutfitGrid from './OutfitGrid.jsx'

const rank = (item) => (LAYER_ORDER.includes(item.category) ? LAYER_ORDER.indexOf(item.category) : LAYER_ORDER.length)

// Комплект на фигуре: вещи без фона — на фигуре в обычном порядке слоёв, обувь и аксессуары тоже.
// Плиток под фигурой нет — они в режиме «Плитками» (HANDBOOK 8). Вещь без фото на фигуру не встанет —
// называем её строкой. Ни одной вещи без фона — просто плитки, пустая фигура ничего не скажет
export default function OutfitOnFigure({ figure, items, missing = [], label }) {
  const worn = items.filter(onFigure).sort((a, b) => rank(a) - rank(b))
  const rest = items.filter((item) => !onFigure(item))
  if (!worn.length) return <OutfitGrid items={items} missing={missing} label={label} />
  return (
    <>
      <Box sx={{ display: 'flex', justifyContent: 'center' }}>
        <FigureView figure={figure} items={worn.map(toFigureItem)} sx={{ height: 400 }} />
      </Box>
      {rest.length > 0 && (
        <Typography variant="caption" component="p" align="center" sx={{ color: 'text.secondary', mt: 1 }}>
          {`Ещё в комплекте: ${rest.map((item) => item.name).join(', ')}`}
        </Typography>
      )}
    </>
  )
}
