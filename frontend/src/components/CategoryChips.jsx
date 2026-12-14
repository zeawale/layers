import { Box, Chip } from '@mui/material'

// Ряд категорий-чипов с прокруткой вбок, выбранная залита (гардероб, конструктор).
// options — [{ value, label }], value — выбранная; ряд выходит за поля экрана, чтобы чипы уезжали под край
export default function CategoryChips({ options, value, onChange, sx }) {
  return (
    <Box role="tablist" sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 1, mx: -3, px: 3, scrollbarWidth: 'none', ...sx }}>
      {options.map((o) => (
        <Chip
          key={o.value ?? 'all'}
          role="tab"
          aria-selected={o.value === value}
          label={o.label}
          onClick={() => onChange(o.value)}
          color={o.value === value ? 'primary' : 'default'}
          variant={o.value === value ? 'filled' : 'outlined'}
          sx={{ flexShrink: 0 }}
        />
      ))}
    </Box>
  )
}
