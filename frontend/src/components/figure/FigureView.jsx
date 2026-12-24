import { Box } from '@mui/material'

import FigureBody from './FigureBody.jsx'
import { DEFAULT_FIGURE } from './options.js'
import { VIEW_H, VIEW_W } from './shapes.js'
import usePlaced from './usePlaced.js'

const pct = (value, whole) => `${(value / whole) * 100}%`

// Вещи на фигуре. Снизу вверх: волосы за спиной, силуэт, вещи без фона в порядке слоёв,
// пряди поверх плеч, голова и макушка, шапка и очки. figure — из профиля (null — по умолчанию).
// items — [{ id, name, category, src, dx, dy, scale, rotate, half }] снизу вверх (figureItems.js), место каждой
// считает usePlaced. showBody, showHair — скрыть силуэт или причёску. boxRef — рамка фигуры, по ней
// конструктор переводит пальцы в координаты фигуры. Растянутая вещь выходит за рамку — обрезает тот, кто ставит фигуру
export default function FigureView({ figure, items, showBody = true, showHair = true, boxRef, sx }) {
  const full = { ...DEFAULT_FIGURE, ...figure }
  const placed = usePlaced(full, items)

  // Место — через transform: пока вещь двигают, браузер только сдвигает готовую картинку
  const itemImage = ({ item, box, half, part: [from, to], ready }) => (
    <Box
      key={item.id}
      component="img"
      src={item.src}
      alt={item.name}
      draggable={false}
      style={{
        left: pct(box.left, VIEW_W),
        top: pct(box.top, VIEW_H),
        width: pct(box.width, VIEW_W),
        height: pct(box.height, VIEW_H),
        clipPath: half === 'whole' ? 'none' : `inset(0 ${(1 - to) * 100}% 0 ${from * 100}%)`,
        transform: `translate(${pct(item.dx * VIEW_W, box.width)}, ${pct(item.dy * VIEW_H, box.height)}) rotate(${item.rotate}deg) scale(${item.scale})`,
        // Пока силуэт вещи меряется, место неизвестно: показать её сейчас — она прыгнет
        opacity: ready ? 1 : 0,
      }}
      sx={{ position: 'absolute', maxWidth: 'none', objectFit: 'contain', pointerEvents: 'none' }}
    />
  )

  return (
    <Box ref={boxRef} sx={{ position: 'relative', aspectRatio: `${VIEW_W} / ${VIEW_H}`, ...sx }}>
      <FigureBody part="behind" figure={full} showBody={showBody} showHair={showHair} />
      {placed.filter((p) => !p.top).map(itemImage)}
      <FigureBody part="front" figure={full} showBody={showBody} showHair={showHair} />
      {placed.filter((p) => p.top).map(itemImage)}
    </Box>
  )
}
