import { Box, Link, Typography } from '@mui/material'
import AutoAwesomeOutlined from '@mui/icons-material/AutoAwesomeOutlined'

import ItemPhoto from '../../components/ItemPhoto.jsx'

// Итог распознавания над формой (макет 3.6): золотистая карточка — поля заполнились сами,
// белая — распознать не вышло или человек решил заполнить сам
const STATES = {
  auto: { bg: 'tint.gold', icon: <AutoAwesomeOutlined sx={{ width: 16, height: 16, flexShrink: 0, color: 'gold.dark' }} />, title: 'Заполнили автоматически', text: 'Проверь поля — любое можно исправить' },
  manual: { bg: 'background.paper', icon: null, title: 'Заполни поля сам', text: 'По фото это быстро' },
}

// «Переснять фото» — вернуться к шагу фото
export default function AutoCard({ src, auto, onRetake }) {
  const state = STATES[auto ? 'auto' : 'manual']
  return (
    <Box sx={{ display: 'flex', gap: 1.5, p: 1.5, mb: 2.5, borderRadius: '20px', bgcolor: state.bg }}>
      <ItemPhoto src={src} whole sx={{ width: 84, aspectRatio: '84 / 100', borderRadius: '14px', bgcolor: 'background.paper' }} />
      <Box sx={{ minWidth: 0, py: 0.5 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 0.5 }}>
          {state.icon}
          <Typography variant="subtitle1" noWrap>{state.title}</Typography>
        </Box>
        <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1 }}>{state.text}</Typography>
        <Link component="button" type="button" variant="subtitle2" onClick={onRetake} sx={{ color: 'primary.main' }}>
          Переснять фото
        </Link>
      </Box>
    </Box>
  )
}
