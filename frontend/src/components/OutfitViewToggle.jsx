import { Box, ButtonBase, Typography } from '@mui/material'

const OPTIONS = [
  { value: 'figure', label: 'На фигуре' },
  { value: 'tiles', label: 'Плитками' },
]

// Переключатель «На фигуре / Плитками» над комплектом дня — на главном и в дне истории
export default function OutfitViewToggle({ view, onChange, sx }) {
  return (
    <Box role="group" aria-label="Как показать комплект" sx={{ display: 'inline-flex', p: 0.5, gap: 0.5, borderRadius: 999, bgcolor: 'tint.neutral', ...sx }}>
      {OPTIONS.map((o) => {
        const active = o.value === view
        return (
          <ButtonBase
            key={o.value}
            onClick={() => onChange(o.value)}
            aria-pressed={active}
            sx={{ px: 1.5, py: 0.5, borderRadius: 999, bgcolor: active ? 'background.paper' : 'transparent', color: active ? 'text.primary' : 'text.secondary' }}
          >
            <Typography variant="subtitle2" component="span">{o.label}</Typography>
          </ButtonBase>
        )
      })}
    </Box>
  )
}
