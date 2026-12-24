import { Box, Button, Typography } from '@mui/material'
import { keyframes } from '@emotion/react'
import EditOutlined from '@mui/icons-material/EditOutlined'

import OutfitGrid from '../../components/OutfitGrid.jsx'
import OutfitOnFigure from '../../components/OutfitOnFigure.jsx'
import OutfitViewToggle from '../../components/OutfitViewToggle.jsx'
import FeedbackBar from '../../components/FeedbackBar.jsx'
import Panel from '../../components/Panel.jsx'
import useOutfitView from '../../hooks/useOutfitView.js'
import useSwipe from '../../hooks/useSwipe.js'
import OutfitChips from './OutfitChips.jsx'
import VariantButton from './VariantButton.jsx'
import VariantDots from './VariantDots.jsx'

const appear = keyframes`from { opacity: 0; } to { opacity: 1; }`

// Комплект дня (макеты 2.0, 2.1, 2.8): заголовок с «↻ N из M», вещи на фигуре или плитками, точки вариантов
// и чипы. Объяснения движка нет (HANDBOOK 8): оно называло вещи, которых не видно на фигуре.
// Свайп по комплекту — соседний вариант. Чего не хватило — пустые слоты среди плиток (2.2)
// figure — фигура из профиля: с ней показан вариант, у которого своего образа нет (API.md, Outfit, figure); onEdit — открыть конструктор с вещами этого варианта
export default function OutfitCard({ day, outfit, figure, label, variants, feedback, onEdit }) {
  const { items, missing } = outfit
  // canMore — можно попросить ещё вариант: лимит не исчерпан и бэк не ответил «другого нет»
  const { canMore } = variants
  // Пока идёт запрос вариантов или оценки, остальное ждёт: «Надет» уходит на тот вариант, что выбран на бэке
  const saving = variants.busy || feedback.busy
  const go = (delta) => !feedback.busy && variants.step(delta)
  const swipe = useSwipe({ onLeft: () => go(1), onRight: () => go(-1) })
  const [view, setView] = useOutfitView()
  // Номер среди вариантов движка: свой вариант из конструктора — «Свой», лимит он не тратит
  const engine = day.variants.filter((v) => !v.custom)
  const number = outfit.custom ? null : engine.findIndex((v) => v.id === outfit.id) + 1
  return (
    <>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, minHeight: 38, mb: 2.5 }}>
        <Typography variant="h3" component="h2">Комплект на сегодня</Typography>
        <VariantButton variant={number} max={day.variants_max} canMore={canMore} busy={variants.busy} disabled={feedback.busy} onClick={variants.another} />
      </Box>
      {items.length === 0 && missing.length === 0 && (
        <Panel shadow sx={{ p: 2.5, mb: 2.5 }}>
          <Typography variant="body2" sx={{ color: 'text.secondary' }}>Под эту погоду в гардеробе ничего не нашлось — добавь вещи.</Typography>
        </Panel>
      )}
      {(items.length > 0 || missing.length > 0) && (
        <Panel shadow sx={{ p: 1.5, pb: 2.5, mb: 2.5 }}>
          {items.length > 0 && <OutfitViewToggle view={view} onChange={setView} sx={{ mb: 1.5 }} />}
          {/* Новый вариант проявляется, а не подменяется рывком; pan-y — вертикальная прокрутка работает как обычно */}
          <Box key={outfit.id} {...swipe} sx={{ touchAction: 'pan-y', animation: `${appear} 0.2s ease-out` }}>
            {view === 'figure'
              ? <OutfitOnFigure figure={outfit.figure ?? figure} items={items} layers={outfit.layers} shifts={outfit.shifts} missing={missing} label={label} />
              : <OutfitGrid items={items} missing={missing} label={label} />}
          </Box>
          <VariantDots
            variants={day.variants}
            selectedId={day.selected_id}
            canMore={canMore}
            disabled={saving}
            onSelect={variants.select}
          />
          {items.length > 0 && (
            <OutfitChips items={items} label={label} sx={{ mt: day.variants.length > 1 || !canMore ? 1.25 : 2.25 }} />
          )}
          {items.length > 0 && (
            <Button variant="outlined" fullWidth startIcon={<EditOutlined />} onClick={() => onEdit(items)} disabled={saving} sx={{ mt: 2 }}>
              Изменить в конструкторе
            </Button>
          )}
        </Panel>
      )}
      <FeedbackBar
        feedback={outfit.feedback}
        busy={saving}
        onRate={(rating) => feedback.rate(outfit, rating)}
        onWorn={() => feedback.toggleWorn(outfit)}
      />
    </>
  )
}
