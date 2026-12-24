import { Box, ButtonBase, IconButton, Typography } from '@mui/material'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'

import FigureView from '../../components/figure/FigureView.jsx'
import { onFigure, shiftsById, toFigureItem } from '../../components/figure/figureItems.js'
import { formatDayMonth } from '../../format.js'

// Карточка «моего комплекта»: фигура с вещами, название (нет — дата создания) и число вещей.
// figure — фигура из профиля: с ней показан комплект, у которого своего образа нет (API.md, Look, figure).
// Комплект без вещей остаётся (вещи удалили из гардероба) — подписываем и предлагаем удалить (API.md)
export default function LookCard({ look, figure, onOpen, onDelete }) {
  const title = look.name ?? `Комплект от ${formatDayMonth(look.created_at)}`
  const empty = look.items.length === 0
  const shifts = shiftsById(look.shifts)
  return (
    <Box sx={{ position: 'relative', minWidth: 0, borderRadius: '20px', bgcolor: 'background.paper', boxShadow: (t) => t.custom.cardShadow }}>
      <ButtonBase onClick={onOpen} sx={{ display: 'block', width: '100%', p: 1.5, textAlign: 'left', borderRadius: '20px' }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', height: 200, overflow: 'hidden' }}>
          <FigureView figure={look.figure ?? figure} items={look.items.filter(onFigure).map((item) => toFigureItem(item, shifts[item.id]))} sx={{ height: '100%' }} />
        </Box>
        <Typography variant="subtitle1" noWrap sx={{ mt: 1 }}>{title}</Typography>
        <Typography variant="subtitle2" sx={{ color: 'text.secondary' }}>
          {empty ? 'Вещей не осталось' : `Вещей: ${look.items.length}`}
        </Typography>
      </ButtonBase>
      <IconButton aria-label={`Удалить «${title}»`} onClick={onDelete} sx={{ position: 'absolute', top: 6, right: 6, color: 'text.secondary' }}>
        <DeleteOutlineIcon fontSize="small" />
      </IconButton>
    </Box>
  )
}
