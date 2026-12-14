import { useMemo, useState } from 'react'
import { Box } from '@mui/material'

import { LoadError, Loading } from '../../components/LoadState.jsx'
import StyleStep, { sortStyles, toggleStyle } from '../../components/StyleStep.jsx'
import useAttributes from '../../hooks/useAttributes.js'
import SaveButton from './SaveButton.jsx'
import useSave from './useSave.js'

// Макет 4.4 — шаг стиля из онбординга с «Сохранить». Повторное нажатие на стиль снимает выбор, стилей может быть несколько
export default function StyleEdit() {
  const { user, saving, error, run } = useSave()
  const { attrs, loading, error: attrsError, retry } = useAttributes()
  const styles = useMemo(() => sortStyles(attrs?.style ?? []), [attrs])
  const prefs = user.preferences
  const [chosen, setChosen] = useState(prefs.styles)
  // Порядок выбора не важен: «Сохранить» активна, только когда набор стилей другой
  const changed = chosen.length !== prefs.styles.length || chosen.some((v) => !prefs.styles.includes(v))

  if (loading) return <Loading />
  if (attrsError) return <LoadError message={attrsError} onRetry={retry} />

  return (
    <Box>
      <StyleStep styles={styles} values={chosen} onToggle={(value) => setChosen((c) => toggleStyle(c, value))} />
      <SaveButton
        // preferences заменяется целиком: цвета отправляем как были
        onClick={() => run({ preferences: { ...prefs, styles: chosen } })}
        saving={saving}
        disabled={!changed}
        error={error}
      />
    </Box>
  )
}
