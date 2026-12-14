import { Box } from '@mui/material'

import { itemPhotoUrl } from '../../api/photos.js'
import ItemTile from './ItemTile.jsx'

// Сетка вещей в две колонки (макеты 3.0, 3.10). minmax(0, 1fr): длинное название не раздвигает колонку шире экрана.
// selected — id выбранных или null вне режима выбора. Место под «Удалить (N)» даёт AppLayout, как под нижнюю панель
export default function ItemGrid({ items, label, selected, onOpen, onToggle }) {
  const selecting = selected !== null
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', columnGap: 1.5, rowGap: 2, pb: 2 }}>
      {items.map((item) => (
        <ItemTile
          key={item.id}
          image={itemPhotoUrl(item.photo)}
          title={item.name}
          subtitle={`${label('category', item.category)} · ${label('color', item.color).toLowerCase()}`}
          selecting={selecting}
          selected={selecting && selected.includes(item.id)}
          onClick={() => (selecting ? onToggle(item.id) : onOpen(item.id))}
        />
      ))}
    </Box>
  )
}
