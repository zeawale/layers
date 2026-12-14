import { Box, Button, Typography } from '@mui/material'

// Конструктор без вещей: на фигуру встают только вещи с вырезанным фото
export default function NoCutouts({ onAdd }) {
  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center', gap: 1 }}>
      <Typography variant="h3" component="p">Пока не из чего собирать</Typography>
      <Typography sx={{ color: 'text.secondary' }}>
        На фигуру встают вещи с фото: фон с них убирается сам. Добавь вещь с фото — она появится здесь
      </Typography>
      <Button variant="contained" onClick={onAdd} sx={{ mt: 2 }}>Добавить вещь</Button>
    </Box>
  )
}
