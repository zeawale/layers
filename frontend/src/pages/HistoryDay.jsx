import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined'
import CheckroomOutlined from '@mui/icons-material/CheckroomOutlined'

import { getHistory } from '../api/outfit.js'
import { getMe } from '../api/users.js'
import FeedbackBar from '../components/FeedbackBar.jsx'
import EmptyPanel from '../components/EmptyPanel.jsx'
import { LoadError, Loading } from '../components/LoadState.jsx'
import NoConnection from '../components/NoConnection.jsx'
import OutfitGrid from '../components/OutfitGrid.jsx'
import OutfitOnFigure from '../components/OutfitOnFigure.jsx'
import OutfitViewToggle from '../components/OutfitViewToggle.jsx'
import Panel from '../components/Panel.jsx'
import ScreenHeader from '../components/ScreenHeader.jsx'
import Toast from '../components/Toast.jsx'
import { formatDayLong } from '../format.js'
import useAttributes from '../hooks/useAttributes.js'
import useFeedback from '../hooks/useFeedback.jsx'
import useOutfitView from '../hooks/useOutfitView.js'
import RatingNote from './history/RatingNote.jsx'
import WeatherChip from './history/WeatherChip.jsx'

// Макеты 4.1 «История · прошлый день» и 4.1a «без отметки». Отдельного GET /outfit/{id} в API нет —
// берём день из истории: те же 30 дней, что в списке, а с экрана «Нравится» — с state.from, даты регистрации.
// state.back — куда ведёт «назад»: в историю или обратно в «Нравится»
export default function HistoryDay() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { state } = useLocation()
  const { label, attrs, error: attrsError, retry: retryAttrs } = useAttributes()
  const [outfit, setOutfit] = useState(undefined) // undefined — грузится, null — такого дня в истории нет
  const [figure, setFigure] = useState(undefined) // фигура из профиля: null — по умолчанию
  const [view, setView] = useOutfitView()
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const [editing, setEditing] = useState(false) // поменять уже поставленную оценку
  const [toast, setToast] = useState(null)
  const feedback = useFeedback((u) => { setOutfit(u); setEditing(false) }, setToast)

  useEffect(() => {
    setError(null)
    Promise.all([getHistory({ from: state?.from }), getMe()])
      .then(([data, me]) => {
        setOutfit(data.outfits.find((o) => String(o.id) === id) ?? null)
        setFigure(me.figure)
      })
      .catch(setError)
  }, [id, attempt, state?.from])

  const retry = () => { setAttempt((n) => n + 1); retryAttrs() }
  const toList = () => navigate(state?.back ?? '/history')
  if (error?.offline) return <NoConnection onRetry={retry} />
  const failed = error?.message || attrsError

  return (
    <Box sx={{ px: 3, pt: 2.5, pb: 2 }}>
      <ScreenHeader title="Комплект дня" muted onBack={toList} />

      {failed && <LoadError message={failed} onRetry={retry} />}
      {!failed && (outfit === undefined || !attrs) && <Loading />}

      {!failed && outfit === null && (
        <EmptyPanel
          icon={<CalendarMonthOutlined />}
          title="Этого дня нет в истории"
          text="История хранит последние 30 дней."
          action="К истории"
          onAction={toList}
        />
      )}

      {!failed && outfit && attrs && (
        <>
          <Typography variant="h2" component="h1" sx={{ mb: 1.5 }}>{formatDayLong(outfit.date)}</Typography>
          <WeatherChip weather={outfit.weather} />
          {outfit.items.length > 0 ? (
            <>
              {/* Удалённые вещи из прошлых комплектов пропадают — плиток может быть меньше, чем было */}
              <Panel shadow sx={{ p: 1.5, mb: 2.5 }}>
                <OutfitViewToggle view={view} onChange={setView} sx={{ mb: 1.5 }} />
                {view === 'figure'
                  ? <OutfitOnFigure figure={outfit.figure ?? figure} items={outfit.items} layers={outfit.layers} shifts={outfit.shifts} label={label} />
                  : <OutfitGrid items={outfit.items} label={label} />}
              </Panel>
              {outfit.feedback?.rating && !editing ? (
                <RatingNote feedback={outfit.feedback} onEdit={() => setEditing(true)} />
              ) : (
                <FeedbackBar
                  past
                  feedback={outfit.feedback}
                  busy={feedback.busy}
                  onRate={(rating) => feedback.rate(outfit, rating)}
                  onWorn={() => feedback.toggleWorn(outfit)}
                />
              )}
            </>
          ) : (
            // Пустой день (HANDBOOK 8): вещей не было или их удалили — без объяснения и оценок, оценивать нечего
            <EmptyPanel
              icon={<CheckroomOutlined />}
              title="В этот день вещей не было"
              text="Гардероб был пуст или вещи из комплекта потом удалили."
              action="В гардероб"
              onAction={() => navigate('/wardrobe')}
            />
          )}
        </>
      )}

      <Toast {...toast} onClose={() => setToast(null)} />
    </Box>
  )
}
