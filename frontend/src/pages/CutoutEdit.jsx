import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Alert, Box, Button, Typography } from '@mui/material'
import { alpha } from '@mui/material/styles'
import AutoFixHighOutlined from '@mui/icons-material/AutoFixHighOutlined'

import { getToken } from '../api/client.js'
import { getItem } from '../api/items.js'
import { autoCutout, itemPhotoUrl, loadPhotoPixels, saveCutout } from '../api/photos.js'
import LeaveFormDialog from '../components/LeaveFormDialog.jsx'
import { LoadError, Loading } from '../components/LoadState.jsx'
import ScreenHeader from '../components/ScreenHeader.jsx'
import EraserTools from './cutout/EraserTools.jsx'
import useEraser from './cutout/useEraser.js'

// Подчистить фон (HANDBOOK 8): кнопкой — сервис вырежет вещь заново — или ластиком по вещи без фона,
// а если модель вещь потеряла — по фото.
// Сохраняем PNG с холста, бэк обрезает поля и меняет cutout_url (API.md, PUT /photos/{id}/cutout)
export default function CutoutEdit() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [item, setItem] = useState(null)
  const [pixels, setPixels] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [cutting, setCutting] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const eraser = useEraser(pixels)

  useEffect(() => {
    setError('')
    getItem(id)
      .then(async (found) => {
        setItem(found)
        if (found.photo) setPixels(await loadPhotoPixels(itemPhotoUrl(found.photo)))
      })
      .catch((err) => setError(err.message))
  }, [id, attempt])

  const toItem = (state) => navigate(`/wardrobe/${id}`, { replace: true, state })
  const back = () => (eraser.changed && !saving ? setLeaving(true) : toItem())

  // Секунд 10: модель вырезает вещь из исходного фото. На бэке ничего не меняется, пока не нажмут «Сохранить»
  async function cut() {
    setCutting(true)
    setSaveError('')
    try {
      eraser.replace(await autoCutout(item.photo.id))
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setCutting(false)
    }
  }

  async function save() {
    setSaving(true)
    setSaveError('')
    try {
      await saveCutout(item.photo.id, await eraser.toBlob())
      toItem({ notice: 'Фон подчищен' })
    } catch (err) {
      setSaveError(err.message)
      setSaving(false)
    }
  }

  if (!getToken()) return <Navigate to="/login" replace />

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', px: 3, pt: 2.5, pb: 3 }}>
      <ScreenHeader title="Подчистить фон" onBack={back} />
      {error && <LoadError message={error} onRetry={() => setAttempt((n) => n + 1)} />}
      {!error && !item && <Loading />}
      {item && !item.photo && <Alert severity="info">У вещи нет фото — подчищать нечего.</Alert>}

      {item?.photo && (
        <>
          <Typography variant="body2" sx={{ color: 'text.secondary', mb: 1.5 }}>
            Сервис уберёт фон сам. Что осталось — сотри пальцем, лишнее верни кнопкой «Вернуть».
          </Typography>
          <Box
            sx={(t) => ({
              position: 'relative', display: 'flex', justifyContent: 'center', borderRadius: '20px', overflow: 'hidden', mb: 2,
              backgroundColor: 'background.paper',
              backgroundImage: `repeating-conic-gradient(${t.palette.divider} 0 25%, transparent 0 50%)`,
              backgroundSize: '20px 20px',
            })}
          >
            {!pixels && <Box sx={{ py: 8 }}><Loading /></Box>}
            <Box
              component="canvas"
              ref={eraser.canvas}
              {...eraser.handlers}
              sx={{ display: pixels ? 'block' : 'none', maxWidth: '100%', maxHeight: '46dvh', touchAction: 'none', cursor: 'crosshair', pointerEvents: cutting ? 'none' : 'auto' }}
            />
            {cutting && (
              <Box sx={(t) => ({ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', bgcolor: alpha(t.palette.background.paper, 0.8) })}>
                <Loading />
                <Typography variant="body2" role="status">Убираем фон, секунд 10…</Typography>
              </Box>
            )}
          </Box>
          <Button variant="outlined" startIcon={<AutoFixHighOutlined />} disabled={!pixels || cutting || saving} onClick={cut} sx={{ mb: 1.5 }}>
            Убрать фон автоматически
          </Button>
          <EraserTools
            mode={eraser.mode}
            onMode={eraser.setMode}
            size={eraser.size}
            onSize={eraser.setSize}
            canUndo={eraser.canUndo}
            onUndo={eraser.undoLast}
          />
          {saveError && <Alert severity="error" sx={{ mt: 2 }}>{saveError}</Alert>}
          <Box sx={{ flex: 1, minHeight: 16 }} />
          <Button variant="contained" size="large" disabled={!eraser.changed || saving || cutting} onClick={save}>
            {saving ? 'Сохраняем…' : 'Сохранить'}
          </Button>
        </>
      )}
      <LeaveFormDialog open={leaving} onLeave={() => toItem()} onStay={() => setLeaving(false)} />
    </Box>
  )
}
