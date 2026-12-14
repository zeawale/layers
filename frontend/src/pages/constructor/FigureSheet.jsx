import { Box, ButtonBase, Switch, Typography } from '@mui/material'

import BottomSheet from '../../components/BottomSheet.jsx'
import FigureView from '../../components/figure/FigureView.jsx'
import { BODY_OPTIONS, HAIR_COLOR_OPTIONS, HAIR_OPTIONS, LEGS_OPTIONS, SIZE_OPTIONS } from '../../components/figure/options.js'
import ToggleRow from '../../components/ToggleRow.jsx'

// Шторка «Причёска и фигура»: тип фигуры, размер, длина ног, причёска, цвет волос и что показывать.
// figure — текущая фигура, onChange(новая) — сразу видно на фигуре; сохраняет экран при закрытии шторки
export default function FigureSheet({ open, figure, onChange, showBody, showHair, onShowBody, onShowHair, onClose }) {
  const set = (field) => (value) => onChange({ ...figure, [field]: value })
  return (
    <BottomSheet open={open} title="Причёска и фигура" onClose={onClose}>
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1.5 }}>
        <ToggleRow label="Фигура" options={BODY_OPTIONS} isActive={(v) => figure.body === v} onToggle={set('body')} />
        <ToggleRow label="Размер" options={SIZE_OPTIONS} isActive={(v) => figure.size === v} onToggle={set('size')} />
        <ToggleRow label="Ноги" options={LEGS_OPTIONS} isActive={(v) => figure.legs === v} onToggle={set('legs')} />

        <Box>
          <Typography variant="caption" component="p" sx={{ color: 'text.secondary', mb: 1 }}>Причёска</Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 1 }}>
            {HAIR_OPTIONS.map((o) => (
              <ButtonBase
                key={o.value}
                onClick={() => set('hair')(o.value)}
                aria-label={o.label}
                aria-pressed={figure.hair === o.value}
                sx={{ display: 'block', borderRadius: '14px', border: '2px solid', borderColor: figure.hair === o.value ? 'primary.main' : 'divider', bgcolor: 'background.default', overflow: 'hidden', height: 72 }}
              >
                {/* Только голова: фигура крупно, верх рамки */}
                <FigureView figure={{ ...figure, hair: o.value }} items={[]} sx={{ width: '200%', ml: '-50%', mt: '-6%' }} />
              </ButtonBase>
            ))}
          </Box>
        </Box>

        <Box>
          <Typography variant="caption" component="p" sx={{ color: 'text.secondary', mb: 1 }}>Цвет волос</Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {HAIR_COLOR_OPTIONS.map((o) => (
              <ButtonBase
                key={o.value}
                onClick={() => set('hair_color')(o.value)}
                aria-label={o.label}
                aria-pressed={figure.hair_color === o.value}
                sx={{ width: 34, height: 34, borderRadius: '50%', bgcolor: `hair.${o.value}`, outline: '2px solid', outlineOffset: 2, outlineColor: figure.hair_color === o.value ? 'primary.main' : 'transparent' }}
              />
            ))}
          </Box>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography>Показывать фигуру</Typography>
          <Switch checked={showBody} onChange={(e) => onShowBody(e.target.checked)} />
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: -1.5 }}>
          <Typography>Показывать причёску</Typography>
          <Switch checked={showHair} onChange={(e) => onShowHair(e.target.checked)} />
        </Box>
      </Box>
    </BottomSheet>
  )
}
