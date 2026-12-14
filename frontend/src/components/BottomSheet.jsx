import { Box, Drawer, Typography } from '@mui/material'

// Шторка снизу: полоска-ручка, заголовок и содержимое. Фото профиля, «Слои» и «Причёска и фигура»
// в конструкторе. Высокое содержимое прокручивается внутри шторки
export default function BottomSheet({ open, title, onClose, children }) {
  return (
    <Drawer
      anchor="bottom"
      open={open}
      onClose={onClose}
      slotProps={{ paper: { sx: { maxWidth: 390, mx: 'auto', maxHeight: '88dvh', borderTopLeftRadius: 28, borderTopRightRadius: 28 } } }}
    >
      <Box sx={{ px: 3, pt: 1, pb: 3 }}>
        <Box sx={{ width: 40, height: 4, borderRadius: 2, bgcolor: 'divider', mx: 'auto', mb: 1 }} />
        <Typography variant="h3" component="h2" sx={{ mb: 0.5 }}>{title}</Typography>
        {children}
      </Box>
    </Drawer>
  )
}
