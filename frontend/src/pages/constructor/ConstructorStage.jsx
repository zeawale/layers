import { Box, IconButton, Typography } from '@mui/material'
import CasinoOutlinedIcon from '@mui/icons-material/CasinoOutlined'
import FaceOutlinedIcon from '@mui/icons-material/FaceOutlined'
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined'

import FigureView from '../../components/figure/FigureView.jsx'

// Фигура конструктора с кнопками справа: «Слои», «Фигура» (причёска и тело), «Случайно».
// items — вещи для FigureView (figureItems.js). Их двигают, растягивают и крутят пальцами:
// onShift(id, { dx, dy, scale, rotate }) — отпустили вещь
export default function ConstructorStage({ figure, items, onShift, hasItems, showBody, showHair, onLayers, onFigure, onShuffle }) {
  return (
    <Box sx={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', py: 1 }}>
      <FigureView
        figure={figure}
        items={items}
        onShift={onShift}
        showBody={showBody}
        showHair={showHair}
        sx={{ height: '46dvh', minHeight: 300 }}
      />
      {hasItems && (
        <Typography variant="caption" align="center" sx={{ color: 'text.secondary', mt: 0.5 }}>
          Двигай вещь пальцем, двумя — растягивай и крути. Половинка — в «Слоях»
        </Typography>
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
