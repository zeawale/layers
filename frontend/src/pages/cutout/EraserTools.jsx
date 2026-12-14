import { Box, IconButton, Slider, ToggleButton, ToggleButtonGroup } from '@mui/material'
import UndoIcon from '@mui/icons-material/Undo'

// Панель ластика: «Стереть / Вернуть», размер кисти с кружком-образцом и «Отменить» последний мазок
export default function EraserTools({ mode, onMode, size, onSize, canUndo, onUndo }) {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <ToggleButtonGroup exclusive fullWidth value={mode} onChange={(_, v) => v && onMode(v)} size="small">
          <ToggleButton value="erase">Стереть</ToggleButton>
          <ToggleButton value="restore">Вернуть</ToggleButton>
        </ToggleButtonGroup>
        <IconButton aria-label="Отменить" disabled={!canUndo} onClick={onUndo} sx={{ border: 1, borderColor: 'divider', flexShrink: 0 }}>
          <UndoIcon />
        </IconButton>
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ width: 44, height: 44, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Box sx={{ width: size * 0.7, height: size * 0.7, borderRadius: '50%', border: 2, borderColor: 'primary.main' }} />
        </Box>
        <Slider aria-label="Размер кисти" min={10} max={60} value={size} onChange={(_, v) => onSize(v)} />
      </Box>
    </Box>
  )
}
