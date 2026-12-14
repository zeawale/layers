import { useEffect, useState } from 'react'
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material'

// Сохранить в «Мои комплекты»: название необязательное, до 50 символов (API.md, «Мои комплекты»).
// error — ответ бэка на сохранение (409 «Сохранено 100 комплектов…»): показываем в окне, а не за ним
const NAME_MAX = 50

export default function SaveLookDialog({ open, name, busy, error, onSave, onClose }) {
  const [value, setValue] = useState(name)
  useEffect(() => {
    if (open) setValue(name)
  }, [open, name])
  const trimmed = value.trim()
  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth slotProps={{ paper: { sx: { maxWidth: 342, borderRadius: '24px' } } }}>
      <DialogTitle>Сохранить комплект</DialogTitle>
      <DialogContent>
        <TextField
          autoFocus
          fullWidth
          label="Название"
          placeholder="Например, «В офис»"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          helperText={trimmed.length > NAME_MAX ? `Не длиннее ${NAME_MAX} символов` : 'Можно без названия'}
          error={trimmed.length > NAME_MAX}
          sx={{ mt: 1 }}
        />
        {error && <Alert severity="error" sx={{ mt: 1.5 }}>{error}</Alert>}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={busy}>Отмена</Button>
        <Button variant="contained" disabled={busy || trimmed.length > NAME_MAX} onClick={() => onSave(trimmed || null)}>
          {busy ? 'Сохраняем…' : 'Сохранить'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
