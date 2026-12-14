import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined'

import { getHistory } from '../api/outfit.js'
import EmptyPanel from '../components/EmptyPanel.jsx'
import { LoadError, Loading } from '../components/LoadState.jsx'
import NoConnection from '../components/NoConnection.jsx'
import HistoryRow from './history/HistoryRow.jsx'

// Макет 4.0 «История» (тексты на «ты», HANDBOOK, раздел 8; подзаголовок без рода — «носил/носила» не знаем): последние комплекты по дням, новые сверху (GET /outfit/history — 30 дней,
// по одному выбранному комплекту на день, сегодняшний тоже). Календаря и счётчиков нет — «Идеи на будущее»
export default function History() {
  const navigate = useNavigate()
  const [outfits, setOutfits] = useState(null)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setError(null)
    getHistory()
      .then((data) => setOutfits(data.outfits))
      .catch(setError)
  }, [attempt])

  const retry = () => setAttempt((n) => n + 1)
  if (error?.offline) return <NoConnection onRetry={retry} />

  return (
    <Box sx={{ px: 3, pt: 2.5 }}>
      <Typography variant="h2" component="h1">История</Typography>
      <Typography variant="body2" sx={{ color: 'text.secondary', mt: -0.5, mb: 2.375 }}>Твои комплекты по дням</Typography>

      {error && <LoadError message={error.message} onRetry={retry} />}
      {!error && !outfits && <Loading />}

      {outfits?.length === 0 && (
        <EmptyPanel
          icon={<CalendarMonthOutlined />}
          title="Пока пусто"
          text="Здесь появятся комплекты по дням — начиная с сегодняшнего."
          action="К комплекту дня"
          onAction={() => navigate('/today')}
        />
      )}

      {outfits?.length > 0 && (
        <>
          <Typography variant="h3" component="h2" sx={{ mb: 1.25 }}>Последние комплекты</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25, pb: 2 }}>
            {outfits.map((o) => <HistoryRow key={o.id} outfit={o} onClick={() => navigate(`/history/${o.id}`)} />)}
          </Box>
        </>
      )}
    </Box>
  )
}
