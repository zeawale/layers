import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Alert, Box } from '@mui/material'

import { getToken } from '../api/client.js'
import { createItem } from '../api/items.js'
import ItemForm, { EMPTY_ITEM, itemFieldErrors } from '../components/ItemForm.jsx'
import LeaveFormDialog from '../components/LeaveFormDialog.jsx'
import { LoadError, Loading } from '../components/LoadState.jsx'
import ScreenHeader from '../components/ScreenHeader.jsx'
import useAttributes from '../hooks/useAttributes.js'
import AutoCard from './wardrobe/AutoCard.jsx'
import NotClothingStep from './wardrobe/NotClothingStep.jsx'
import PhotoStep from './wardrobe/PhotoStep.jsx'
import RecognizingStep from './wardrobe/RecognizingStep.jsx'
import useNewItemPhoto from './wardrobe/useNewItemPhoto.js'

// Добавление вещи — макеты 3.4 «Фото» → 3.5 «Распознаём» → 3.6 «Проверка полей», после сохранения — гардероб (3.7).
// На фото не вещь — просим другое. Распознавание только предзаполняет форму, сохраняет человек кнопкой (HANDBOOK, раздел 7)
export default function AddItem() {
  const navigate = useNavigate()
  const { attrs, error: attrsError, retry: retryAttrs } = useAttributes()
  const [item, setItem] = useState(EMPTY_ITEM)
  const [recognized, setRecognized] = useState(EMPTY_ITEM) // форма сразу после распознавания — с ней сравниваем
  const fresh = useNewItemPhoto((fields) => {
    const filled = { ...EMPTY_ITEM, ...fields }
    setItem(filled)
    setRecognized(filled)
  })
  const { stage, preview, photo, auto } = fresh
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [saving, setSaving] = useState(false)

  if (!getToken()) return <Navigate to="/login" replace />

  const toWardrobe = () => navigate('/wardrobe', { replace: true })
  // Что-то поменяли руками после распознавания — крестик сначала спросит. Фото само по себе не изменение:
  // «Переснять фото» и так рядом, а вещь из одного фото без полей не сохранится
  const changed = stage === 'form' && JSON.stringify(item) !== JSON.stringify(recognized)

  async function save() {
    setError('')
    setFieldErrors({})
    setSaving(true)
    try {
      const created = await createItem({ ...item, name: item.name.trim(), photo_id: photo?.id })
      // Гардероб покажет уведомление «добавлена» (макет 3.7)
      navigate('/wardrobe', { replace: true, state: { notice: `«${created.name}» в гардеробе` } })
    } catch (err) {
      if (err.fields) setFieldErrors(itemFieldErrors(err.fields))
      else setError(err.message)
      setSaving(false)
    }
  }

  return (
    <Box sx={{ maxWidth: 390, mx: 'auto', minHeight: '100vh', px: 3, pt: 2.5, pb: 4 }}>
      <ScreenHeader
        title="Новая вещь"
        // Крестик на всех шагах (3.4–3.6) — выйти из добавления; вернуться к фото — «Переснять фото»
        close
        onBack={() => (changed ? setLeaving(true) : toWardrobe())}
        backDisabled={saving}
        right={stage === 'form' ? '2 / 2' : '1 / 2'}
      />

      {stage === 'photo' && <PhotoStep onFile={fresh.take} onManual={fresh.manual} error={fresh.error} />}

      {(stage === 'upload' || stage === 'recognize') && <RecognizingStep key={stage} preview={preview} stage={stage} onSkip={fresh.skip} />}

      {stage === 'not_clothing' && <NotClothingStep preview={preview} onRetake={fresh.retake} onKeep={fresh.skip} />}

      {stage === 'form' && (
        <>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

          {preview && <AutoCard src={preview} auto={auto.category || auto.color} onRetake={fresh.retake} />}

          {attrs && (
            <ItemForm
              attrs={attrs}
              value={item}
              onChange={setItem}
              auto={auto}
              errors={fieldErrors}
              onSubmit={save}
              submitLabel="Сохранить в гардероб"
              loading={saving}
            />
          )}
          {!attrs && !attrsError && <Loading />}
          {attrsError && <LoadError message={attrsError} onRetry={retryAttrs} />}
        </>
      )}

      <LeaveFormDialog open={leaving} onLeave={toWardrobe} onStay={() => setLeaving(false)} />
    </Box>
  )
}
