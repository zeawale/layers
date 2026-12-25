import { Button } from '@mui/material'
import { keyframes } from '@emotion/react'
import AutorenewOutlined from '@mui/icons-material/AutorenewOutlined'

const spin = keyframes`to { transform: rotate(360deg); }`

// «↻ 2 из 3» справа от «Комплект на сегодня» (макеты 2.0, 2.1): нажатие — новый вариант.
// Число — номер выбранного среди вариантов движка и variants_max (API.md, OutfitDay); variant null —
// выбран свой комплект из конструктора, подпись «Свой». Лимит исчерпан (canMore false) — нажатие листает
// готовые варианты по кругу (canCycle); листать нечего — кнопка как на 2.8: без белой заливки, серый текст,
// неактивна. Пока собирается вариант или сохраняется переключение (busy), стрелки крутятся.
// disabled — сохраняется оценка: кнопка неактивна
export default function VariantButton({ variant, max, canMore, canCycle, busy, disabled, onClick }) {
  const active = canMore || canCycle
  return (
    <Button
      variant="outlined"
      onClick={onClick}
      disabled={!active || busy || disabled}
      aria-label={`${active && !disabled ? `${canMore ? 'Другой' : 'Следующий'} вариант. Сейчас ` : ''}${variant ? `вариант ${variant} из ${max}` : 'свой комплект'}`}
      aria-busy={busy}
      startIcon={<AutorenewOutlined sx={busy ? { animation: `${spin} 1s linear infinite` } : undefined} />}
      sx={{
        flexShrink: 0,
        minHeight: 38,
        px: 3.25,
        '&.Mui-disabled': { bgcolor: 'transparent', color: 'text.secondary', borderColor: 'outline.main' },
      }}
    >
      {variant ? `${variant} из ${max}` : 'Свой'}
    </Button>
  )
}
