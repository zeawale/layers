import { Box, IconButton, Typography } from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import RemoveIcon from '@mui/icons-material/Remove'
import RestartAltIcon from '@mui/icons-material/RestartAlt'
import RotateLeftIcon from '@mui/icons-material/RotateLeft'
import RotateRightIcon from '@mui/icons-material/RotateRight'
import VerticalSplitOutlinedIcon from '@mui/icons-material/VerticalSplitOutlined'

import { nextHalfLabel } from './half.js'

// Кнопки выбранной вещи под сценой: размер, поворот, половинка, как было, снять. Ничего не выбрано — подсказка
// на том же месте: высота одна, лента вещей не прыгает.
// half — что от вещи сейчас видно: 'left', 'right' или 'whole'; changed — её трогали;
// onNudge({ scale | rotate }) — чуть изменить
export default function ItemBar({ item, empty, half, changed, onNudge, onHalf, onReset, onRemove }) {
  if (!item) {
    return (
      <Box sx={{ height: 44, my: 1, display: 'grid', placeItems: 'center' }}>
        <Typography variant="caption" align="center" sx={{ color: 'text.secondary' }}>
          {empty ? 'Выбери вещи внизу — они встанут на фигуру' : 'Нажми на вещь, чтобы подвинуть, растянуть или повернуть'}
        </Typography>
      </Box>
    )
  }
  const buttons = [
    { label: 'Меньше', icon: <RemoveIcon />, onClick: () => onNudge({ scale: 1 / 1.08 }), disabled: item.scale <= 0.5 },
    { label: 'Больше', icon: <AddIcon />, onClick: () => onNudge({ scale: 1.08 }), disabled: item.scale >= 2 },
    { label: 'Повернуть влево', icon: <RotateLeftIcon />, onClick: () => onNudge({ rotate: -5 }) },
    { label: 'Повернуть вправо', icon: <RotateRightIcon />, onClick: () => onNudge({ rotate: 5 }) },
    { label: nextHalfLabel(half), icon: <VerticalSplitOutlinedIcon />, onClick: onHalf, active: half !== 'whole' },
    { label: 'Вернуть как было', icon: <RestartAltIcon />, onClick: onReset, disabled: !changed },
    { label: 'Снять', icon: <DeleteOutlineIcon />, onClick: onRemove, color: 'error.main' },
  ]
  return (
    <Box role="toolbar" aria-label={item.name} sx={{ height: 44, my: 1, display: 'flex', justifyContent: 'space-between' }}>
      {buttons.map(({ label, icon, active, color = 'primary.main', ...props }) => (
        <IconButton
          key={label}
          aria-label={label}
          title={label}
          {...props}
          sx={{ width: 44, height: 44, color, ...(active && { bgcolor: 'primary.main', color: 'primary.contrastText', '&:hover': { bgcolor: 'primary.main' } }) }}
        >
          {icon}
        </IconButton>
      ))}
    </Box>
  )
}
