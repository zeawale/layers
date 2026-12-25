import { ButtonBase, Skeleton, Typography } from '@mui/material'

import ProfileCard from './ProfileCard.jsx'

// Счётчик под шапкой профиля (4.2): число и подпись, плитка 107×73. icon — рядом с числом вместо подписи:
// у комплектов с «Нравится» слово не помещалось (HANDBOOK, раздел 8). Без подписи число с иконкой стоят по центру,
// само число — как у соседних, и плитка той же высоты: ряд тянет их по самой высокой.
// loading — плашки на месте текста той же высоты, чтобы ряд не прыгал, когда придут числа.
// onClick — плитка ведёт на свой экран: вещи — в гардероб, комплекты — в историю, сердце — в «Нравится»
export default function StatTile({ value, label, icon, loading = false, onClick, title }) {
  const tile = (sx, children) => (
    <ButtonBase onClick={onClick} disabled={loading} aria-label={title} sx={{ flex: 1, minWidth: 0, display: 'flex', borderRadius: '20px', textAlign: 'left' }}>
      <ProfileCard sx={{ flex: 1, minWidth: 0, alignSelf: 'stretch', p: 1.75, ...sx }}>{children}</ProfileCard>
    </ButtonBase>
  )
  if (!loading && !label) {
    return tile({ display: 'flex', alignItems: 'center', justifyContent: 'center' }, (
      <Typography variant="h3" component="p" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75 }}>
        {value}{icon}
      </Typography>
    ))
  }

  return tile({ display: 'block' }, (
    <>
      <Typography variant="h3" sx={{ mb: 0.5 }}>
        {loading ? <Skeleton width={36} /> : value}
      </Typography>
      <Typography variant="caption" component="p" noWrap sx={{ color: 'text.secondary' }}>
        {loading ? <Skeleton width="70%" /> : label}
      </Typography>
    </>
  ))
}
