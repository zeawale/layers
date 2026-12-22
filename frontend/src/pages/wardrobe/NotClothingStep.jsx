import { Box, Button, Typography } from '@mui/material'

import ItemPhoto from '../../components/ItemPhoto.jsx'
import Panel from '../../components/Panel.jsx'

// Распознавание не нашло на фото вещи (API.md, clothing): говорим прямо и просим другое фото.
// Распознавание ошибается, поэтому сохранить всё равно можно — решает человек (HANDBOOK 8)
export default function NotClothingStep({ preview, onRetake, onKeep }) {
  return (
    <Panel shadow sx={{ p: 2.5, textAlign: 'center' }}>
      <ItemPhoto src={preview} whole sx={{ width: 180, aspectRatio: '4 / 5', borderRadius: '20px', mx: 'auto', mb: 2.5, bgcolor: 'background.default' }} />
      <Typography variant="h3" component="h2" sx={{ mb: 1 }}>Похоже, это не вещь</Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>
        На фото не видно одежды, обуви или аксессуара. Загрузи другое — вещь целиком, на однотонном фоне.
      </Typography>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
        <Button variant="contained" size="large" onClick={onRetake}>Выбрать другое фото</Button>
        <Button variant="text" onClick={onKeep}>Это вещь — заполню сам</Button>
      </Box>
    </Panel>
  )
}
