import { Box, Link, Typography } from '@mui/material'
import AutoAwesomeOutlined from '@mui/icons-material/AutoAwesomeOutlined'
import ErrorOutlineOutlined from '@mui/icons-material/ErrorOutlineOutlined'

import ItemPhoto from '../../components/ItemPhoto.jsx'

// Итог распознавания над формой (макет 3.6): золотистая карточка — поля заполнились сами,
// белая — распознать не вышло, терракотовая — похоже, на фото не одежда (API.md, clothing): просим
// переснять, но сохранить можно — решает человек (HANDBOOK 8)
const STATES = {
  auto: { bg: 'tint.gold', icon: <AutoAwesomeOutlined sx={{ width: 16, height: 16, flexShrink: 0, color: 'gold.dark' }} />, title: 'Заполнили автоматически', text: 'Проверь поля — любое можно исправить' },
  manual: { bg: 'background.paper', icon: null, title: 'Распознать не вышло', text: 'Заполни поля по фото — это быстро' },
  notClothing: { bg: 'tint.secondary', icon: <ErrorOutlineOutlined sx={{ width: 16, height: 16, flexShrink: 0, color: 'secondary.main' }} />, title: 'Похоже, это не одежда', text: 'Сфотографируй вещь целиком — или заполни поля сам' },
}

// «Переснять фото» — вернуться к шагу фото
export default function AutoCard({ src, auto, notClothing = false, onRetake }) {
  const state = STATES[notClothing ? 'notClothing' : auto ? 'auto' : 'manual']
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
