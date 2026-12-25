import { useLayoutEffect, useRef, useState } from 'react'
import { Box, ButtonBase, Typography } from '@mui/material'
import CasinoOutlinedIcon from '@mui/icons-material/CasinoOutlined'
import FaceOutlinedIcon from '@mui/icons-material/FaceOutlined'
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined'

import FigureView from '../../components/figure/FigureView.jsx'
import { PLACE_DEFAULT, placeChanged } from '../../components/figure/figureItems.js'
import usePlaced from '../../components/figure/usePlaced.js'
import { nudge, visibleFrame } from './geometry.js'
import { nextHalf } from './half.js'
import ItemBar from './ItemBar.jsx'
import SelectionFrame from './SelectionFrame.jsx'
import useItemGestures from './useItemGestures.js'

// Сцена конструктора: фигура с вещами в своей рамке, справа «Слои», «Фигура» (причёска и тело) и «Случайно»,
// снизу кнопки выбранной вещи. Растянутая вещь обрезается по рамке и не закрывает подписи и кнопки.
// items — вещи для FigureView (figureItems.js); onPlace(id, { dx, dy, scale, rotate, half }) — вещь изменили,
// onRaise(id) — вещь двигают, растягивают или крутят: она встаёт поверх остальных, onRemove(id) — сняли
export default function ConstructorStage({ figure, items, onPlace, onRaise, onRemove, showBody, showHair, onLayers, onFigure, onShuffle }) {
  const stage = useRef(null)
  const box = useRef(null)
  const [chosen, setChosen] = useState(null)
  const [size, setSize] = useState(null) // сцена и рамка фигуры в её пикселях
  const selected = items.some((item) => item.id === chosen) ? chosen : null

  const { live, handlers, onHandleDown } = useItemGestures({
    stage, figure: box, placed: usePlaced(figure, items), selected, onSelect: setChosen, onRaise, onChange: onPlace,
  })
  // Вещь, которую держат пальцами, — на том месте, где она сейчас под пальцами
  const shown = live ? items.map((item) => (item.id === live.id ? { ...item, ...live } : item)) : items
  const current = usePlaced(figure, shown).find((p) => p.item.id === selected)

  useLayoutEffect(() => {
    const measure = () => {
      const [s, f] = [stage.current.getBoundingClientRect(), box.current.getBoundingClientRect()]
      setSize({ width: s.width, height: s.height, figure: { left: f.left - s.left, top: f.top - s.top, width: f.width, height: f.height } })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(stage.current)
    return () => observer.disconnect()
  }, [])

  return (
    <>
      <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flex: '1 1 auto', minHeight: 300 }}>
        <Box
          ref={stage}
          data-testid="stage"
          {...handlers}
          sx={{ position: 'relative', flex: 1, minWidth: 0, overflow: 'hidden', borderRadius: '24px', bgcolor: 'background.paper', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
        >
          <Box sx={{ position: 'absolute', inset: '4px 0', display: 'flex', justifyContent: 'center' }}>
            <FigureView boxRef={box} figure={figure} items={shown} showBody={showBody} showHair={showHair} sx={{ height: '100%' }} />
          </Box>
          {current && size && <SelectionFrame frame={visibleFrame(current, size.figure)} stage={size} onHandleDown={onHandleDown} />}
        </Box>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
          <ToolButton icon={<LayersOutlinedIcon />} label="Слои" onClick={onLayers} />
          <ToolButton icon={<FaceOutlinedIcon />} label="Фигура" onClick={onFigure} />
          <ToolButton icon={<CasinoOutlinedIcon />} label="Случайно" onClick={onShuffle} />
        </Box>
      </Box>
      <ItemBar
        item={current?.item}
        empty={items.length === 0}
        half={current?.half}
        changed={placeChanged(current?.item)}
        onNudge={(step) => { onRaise(selected); onPlace(selected, nudge(current, size.figure, step)) }}
        onHalf={() => onPlace(selected, { half: nextHalf(current.half) })}
        onReset={() => onPlace(selected, PLACE_DEFAULT)}
        onRemove={() => onRemove(selected)}
      />
    </>
  )
}

function ToolButton({ icon, label, onClick }) {
  return (
    <ButtonBase onClick={onClick} sx={{ width: 64, height: 64, display: 'flex', flexDirection: 'column', gap: 0.25, borderRadius: '18px', bgcolor: 'background.paper', color: 'primary.main' }}>
      {icon}
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>{label}</Typography>
    </ButtonBase>
  )
}
