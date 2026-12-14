import { Box, IconButton, Typography } from '@mui/material'
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'

import { itemPhotoUrl } from '../../api/photos.js'
import BottomSheet from '../../components/BottomSheet.jsx'
import ItemPhoto from '../../components/ItemPhoto.jsx'

// Шторка «Слои» в конструкторе: что поверх чего. Сверху списка — верхний слой, как на фигуре.
// layers — вещи снизу вверх; onMove(index, +1 | -1) — выше или ниже, onRemove(index) — снять вещь
export default function LayersSheet({ open, layers, label, onMove, onRemove, onClose }) {
  const shown = layers.map((item, index) => ({ item, index })).reverse()
  return (
    <BottomSheet open={open} title="Слои" onClose={onClose}>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 2 }}>Верхняя вещь в списке лежит поверх остальных</Typography>
      {shown.length === 0 && <Typography sx={{ color: 'text.secondary' }}>На фигуре пока ничего нет</Typography>}
      {shown.map(({ item, index }, row) => (
        <Box key={item.id} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1, borderTop: row ? '1px solid' : 'none', borderColor: 'divider' }}>
          <ItemPhoto src={itemPhotoUrl(item.photo)} whole sx={{ width: 48, borderRadius: '12px', bgcolor: 'background.default' }} />
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="subtitle1" noWrap>{item.name}</Typography>
            <Typography variant="body2" noWrap sx={{ color: 'text.secondary' }}>{label('category', item.category)}</Typography>
          </Box>
          <IconButton aria-label="Выше" disabled={index === layers.length - 1} onClick={() => onMove(index, 1)}><ArrowUpwardIcon fontSize="small" /></IconButton>
          <IconButton aria-label="Ниже" disabled={index === 0} onClick={() => onMove(index, -1)}><ArrowDownwardIcon fontSize="small" /></IconButton>
          <IconButton aria-label="Снять" onClick={() => onRemove(index)} sx={{ color: 'error.main' }}><DeleteOutlineIcon fontSize="small" /></IconButton>
        </Box>
      ))}
    </BottomSheet>
  )
}
