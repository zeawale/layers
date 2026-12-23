import { Box, ButtonBase, Typography } from '@mui/material'

import { itemPhotoUrl } from '../../api/photos.js'
import CategoryChips from '../../components/CategoryChips.jsx'
import CheckCircle from '../../components/CheckCircle.jsx'
import ItemPhoto from '../../components/ItemPhoto.jsx'
import useMouseScroll from '../../hooks/useMouseScroll.js'

// Низ конструктора: категории и лента вещей выбранной категории из гардероба.
// Нажатие надевает вещь (вещь той же категории снимается) или снимает надетую.
// categories — [{ value, label }] из справочника, только те, где есть вещи; onIds — id надетых вещей
export default function CategoryPicker({ categories, category, onCategory, items, onIds, onToggle }) {
  const shown = items.filter((item) => item.category === category)
  // На компьютере ленту листают колесом или тянут мышью: полосы прокрутки у неё нет
  const strip = useMouseScroll()
  return (
    <Box>
      <CategoryChips options={categories} value={category} onChange={onCategory} />
      <Box ref={strip} sx={{ display: 'flex', gap: 1, overflowX: 'auto', py: 1, mx: -3, px: 3, scrollbarWidth: 'none' }}>
        {shown.map((item) => {
          const on = onIds.includes(item.id)
          return (
            <ButtonBase
              key={item.id}
              onClick={() => onToggle(item)}
              aria-pressed={on}
              aria-label={item.name}
              sx={{ flexShrink: 0, display: 'block', width: 84, textAlign: 'left', borderRadius: '16px' }}
            >
              <ItemPhoto
                src={itemPhotoUrl(item.photo)}
                whole
                sx={{ width: 84, aspectRatio: '84 / 100', borderRadius: '16px', bgcolor: 'background.paper', border: '2px solid', borderColor: on ? 'primary.main' : 'transparent' }}
              >
                {on && <CheckCircle checked sx={{ position: 'absolute', top: 6, right: 6 }} />}
              </ItemPhoto>
              <Typography variant="subtitle2" noWrap sx={{ mt: 0.5 }}>{item.name}</Typography>
            </ButtonBase>
          )
        })}
      </Box>
    </Box>
  )
}
