import { useMemo, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, Typography } from '@mui/material'

import { getToken } from '../api/client.js'
import { createLook, updateLook } from '../api/looks.js'
import { wearCustom } from '../api/outfit.js'
import { updateMe } from '../api/users.js'
import BackButton from '../components/BackButton.jsx'
import { sameFigure } from '../components/figure/options.js'
import { LoadError, Loading } from '../components/LoadState.jsx'
import Toast from '../components/Toast.jsx'
import useAttributes from '../hooks/useAttributes.js'
import useGoBack from '../hooks/useGoBack.js'
import CategoryPicker from './constructor/CategoryPicker.jsx'
import ConstructorStage from './constructor/ConstructorStage.jsx'
import FigureSheet from './constructor/FigureSheet.jsx'
import LayersSheet from './constructor/LayersSheet.jsx'
import NoCutouts from './constructor/NoCutouts.jsx'
import SaveLookDialog from './constructor/SaveLookDialog.jsx'
import useConstructorData from './constructor/useConstructorData.js'
import useOutfitLayers from './constructor/useOutfitLayers.js'
import usePlacement from './constructor/usePlacement.js'

// Конструктор комплектов (HANDBOOK 8): вещи без фона поверх фигуры, слои, случайный комплект,
// причёска и фигура. /constructor — с пустой фигуры, ?look=id — «мой комплект»,
// state — комплект дня: itemIds, layers, shifts, figure («Изменить» на главном)
export default function Constructor() {
  const navigate = useNavigate()
  const goBack = useGoBack('/looks')
  const { state } = useLocation()
  const [params] = useSearchParams()
  const lookId = params.get('look')
  const { attrs, label, error: attrsError, retry: retryAttrs } = useAttributes()

  const { layers, setLayers, toggle, move, remove, raise, shuffle } = useOutfitLayers()
  // Как вещи лежат на фигуре — сохраняется в «Мои комплекты» и в комплект дня
  const placement = usePlacement(layers)
  const start = (items, saved) => { setLayers(items); placement.reset(saved) }
  const { wardrobe, figure, setFigure, look, setLook, error, retry: retryData } = useConstructorData(lookId, state, start)
  const [category, setCategory] = useState(null)
  const [sheet, setSheet] = useState(null) // 'layers' | 'figure' | null
  const [showBody, setShowBody] = useState(true)
  const [showHair, setShowHair] = useState(true)
  const [saveOpen, setSaveOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [toast, setToast] = useState(null)

  // Категории — из справочника, только те, где есть вещи без фона
  const categories = useMemo(
    () => (attrs && wardrobe ? attrs.category.filter((c) => wardrobe.some((item) => item.category === c.value)) : []),
    [attrs, wardrobe],
  )
  const current = category ?? categories[0]?.value
  const itemIds = layers.map((item) => item.id)

  function retry() {
    retryData()
    retryAttrs()
  }

  async function act(action) {
    setBusy(true)
    setActionError('')
    try {
      await action()
    } catch (err) {
      setActionError(err.message)
    } finally {
      setBusy(false)
    }
  }

  // Фигура сохраняется в профиль, когда шторку закрыли, — а не на каждое нажатие, и только если её поменяли.
  // У открытого «моего комплекта» и у комплекта дня со своим образом образ свой: он уходит в комплект
  // по «Сохранить» и «Надеть сегодня», а профиль не трогает (HANDBOOK 8)
  const sheetFigure = useRef(null) // фигура, с которой открыли шторку
  const openFigureSheet = () => {
    sheetFigure.current = figure
    setSheet('figure')
  }
  const closeFigureSheet = () => {
    setSheet(null)
    if (!look && !state?.figure && !sameFigure(figure, sheetFigure.current)) act(() => updateMe({ figure }))
  }

  const save = (name) => act(async () => {
    const data = { name, itemIds, shifts: placement.changed, figure }
    setLook(look ? await updateLook(look.id, data) : await createLook(data))
    setSaveOpen(false)
    setToast({ text: 'Комплект сохранён в «Мои комплекты»' })
  })

  const wear = () => act(async () => {
    await wearCustom({ itemIds, shifts: placement.changed, figure })
    navigate('/today', { state: { notice: 'Свой комплект — на сегодня' } })
  })

  // Без токена — на вход, как у остальных экранов без нижней панели
  if (!getToken()) return <Navigate to="/login" replace />
  if (error || attrsError) return <Box sx={{ p: 3 }}><LoadError message={error || attrsError} onRetry={retry} /></Box>
  if (!wardrobe || !figure || !attrs) return <Loading />

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100dvh', px: 3, pt: 2, pb: 3, touchAction: 'manipulation' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <BackButton onClick={goBack} />
        <Typography variant="h3" component="h1" noWrap sx={{ flex: 1, minWidth: 0 }}>
          {look ? look.name ?? 'Мой комплект' : 'Конструктор'}
        </Typography>
      </Box>

      {wardrobe.length === 0 ? (
        <NoCutouts onAdd={() => navigate('/wardrobe/new')} />
      ) : (
        <>
          <ConstructorStage
            figure={figure}
            items={placement.items}
            onPlace={placement.place}
            onRaise={raise}
            onRemove={remove}
            showBody={showBody}
            showHair={showHair}
            onLayers={() => setSheet('layers')}
            onFigure={openFigureSheet}
            onShuffle={() => { shuffle(wardrobe); placement.reset() }}
          />
          <CategoryPicker categories={categories} category={current} onCategory={setCategory} items={wardrobe} onIds={itemIds} onToggle={toggle} />
          {actionError && <Alert severity="error" sx={{ mt: 1.5 }}>{actionError}</Alert>}
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.5, pt: 2 }}>
            <Button variant="outlined" disabled={!layers.length || busy} onClick={() => setSaveOpen(true)}>Сохранить</Button>
            <Button variant="contained" disabled={!layers.length || busy} onClick={wear}>Надеть сегодня</Button>
          </Box>
        </>
      )}

      <LayersSheet
        open={sheet === 'layers'}
        layers={layers}
        halves={placement.halves}
        label={label}
        onHalf={(id, half) => placement.place(id, { half })}
        onMove={move}
        onRemove={remove}
        onClose={() => setSheet(null)}
      />
      <FigureSheet
        open={sheet === 'figure'}
        figure={figure}
        onChange={setFigure}
        showBody={showBody}
        showHair={showHair}
        onShowBody={setShowBody}
        onShowHair={setShowHair}
        onClose={closeFigureSheet}
      />
      <SaveLookDialog open={saveOpen} name={look?.name ?? ''} busy={busy} error={actionError} onSave={save} onClose={() => setSaveOpen(false)} />
      <Toast {...toast} onClose={() => setToast(null)} />
    </Box>
  )
}
