import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box } from '@mui/material'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'

import { getHistory } from '../api/outfit.js'
import { getMe } from '../api/users.js'
import EmptyPanel from '../components/EmptyPanel.jsx'
import { LoadError, Loading } from '../components/LoadState.jsx'
import NoConnection from '../components/NoConnection.jsx'
import ScreenHeader from '../components/ScreenHeader.jsx'
import HistoryRow from './history/HistoryRow.jsx'

// День регистрации на день раньше: created_at в UTC, а «сегодня» бэк считает по городу — так первый день не потеряется
function registeredFrom(createdAt) {
  const day = new Date(createdAt)
  day.setUTCDate(day.getUTCDate() - 1)
  return day.toISOString().slice(0, 10)
}

// «Нравится» — плитка с сердцем в профиле (HANDBOOK 8): комплекты с «Нравится» за всё время, как в истории
// (GET /outfit/history?rating=like от даты регистрации — столько же, сколько в счётчике профиля)
export default function Likes() {
  const navigate = useNavigate()
  const [outfits, setOutfits] = useState(null)
  const [from, setFrom] = useState(null)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setError(null)
    getMe()
      .then((me) => {
        const start = registeredFrom(me.created_at)
        setFrom(start)
        return getHistory({ from: start, rating: 'like' })
      })
      .then((data) => setOutfits(data.outfits))
      .catch(setError)
  }, [attempt])

  const retry = () => setAttempt((n) => n + 1)
  if (error?.offline) return <NoConnection onRetry={retry} />

  return (
    <Box sx={{ px: 3, pt: 2.5, pb: 2 }}>
      <ScreenHeader title="Нравится" onBack={() => navigate('/profile')} />

      {error && <LoadError message={error.message} onRetry={retry} />}
      {!error && !outfits && <Loading />}

      {outfits?.length === 0 && (
        <EmptyPanel
          icon={<FavoriteBorderIcon />}
          title="Пока ничего"
          text="Отмечай «Нравится» у комплекта дня — он появится здесь."
          action="К комплекту дня"
          onAction={() => navigate('/today')}
        />
      )}

      {outfits?.length > 0 && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          {outfits.map((o) => (
            <HistoryRow key={o.id} outfit={o} onClick={() => navigate(`/history/${o.id}`, { state: { from, back: '/likes' } })} />
          ))}
        </Box>
      )}
    </Box>
  )
}
