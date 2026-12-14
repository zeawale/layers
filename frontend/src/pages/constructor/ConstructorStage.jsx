import { Box, IconButton, Typography } from '@mui/material'
import CasinoOutlinedIcon from '@mui/icons-material/CasinoOutlined'
import FaceOutlinedIcon from '@mui/icons-material/FaceOutlined'
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined'

import FigureView from '../../components/figure/FigureView.jsx'
import { toFigureItem } from '../../components/figure/figureItems.js'

// Фигура конструктора с кнопками справа: «Слои», «Фигура» (причёска и тело), «Случайно».
// Вещи двигаются пальцем: shifts — { [id]: { dx, dy } }, onShift(id, dx, dy) — отпустили вещь
export default function ConstructorStage({ figure, layers, shifts, onShift, showBody, showHair, onLayers, onFigure, onShuffle }) {
  return (
    <Box sx={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', py: 1 }}>
      <FigureView
        figure={figure}
        items={layers.map((item) => toFigureItem(item, shifts[item.id]))}
        onShift={onShift}
        showBody={showBody}
        showHair={showHair}
        sx={{ height: '46dvh', minHeight: 300 }}
      />
      {layers.length > 0 && (
        <Typography variant="caption" sx={{ color: 'text.secondary', mt: 0.5 }}>Вещи можно двигать пальцем</Typography>
      )}
      <Box sx={{ position: 'absolute', right: 0, top: 8, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
        <ToolButton icon={<LayersOutlinedIcon />} label="Слои" onClick={onLayers} />
        <ToolButton icon={<FaceOutlinedIcon />} label="Фигура" onClick={onFigure} />
        <ToolButton icon={<CasinoOutlinedIcon />} label="Случайно" onClick={onShuffle} />
      </Box>
    </Box>
  )
}

function ToolButton({ icon, label, onClick }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.25 }}>
      <IconButton onClick={onClick} aria-label={label} sx={{ width: 44, height: 44, bgcolor: 'background.paper', color: 'primary.main', boxShadow: (t) => t.custom.cardShadow, '&:hover': { bgcolor: 'background.paper' } }}>
        {icon}
      </IconButton>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{label}</Typography>
    </Box>
  )
}
