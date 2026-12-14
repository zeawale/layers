import { Button, Typography } from '@mui/material'

import IconCircle from './IconCircle.jsx'
import Panel from './Panel.jsx'

// Белая карточка «пустого» состояния: кружок с иконкой, заголовок, пояснение и одна кнопка.
// Пустой гардероб на главном (2.9), пустая история, день не найден и пустой день в истории (HANDBOOK 8).
// textVariant — body2 внутри карточек главного (2.9), body1 на остальных экранах
export default function EmptyPanel({ icon, tone = 'neutral', title, text, textVariant = 'body1', action, onAction }) {
  return (
    <Panel sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
      <IconCircle tone={tone} sx={{ mb: 2.5 }}>{icon}</IconCircle>
      <Typography variant="h3" component="h2" sx={{ mb: 1.5 }}>{title}</Typography>
      <Typography variant={textVariant} sx={{ color: 'text.secondary', mb: 3 }}>{text}</Typography>
      <Button variant="contained" size="large" fullWidth onClick={onAction}>{action}</Button>
    </Panel>
  )
}
