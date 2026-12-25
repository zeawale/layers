import { Box } from '@mui/material'
import OpenInFullIcon from '@mui/icons-material/OpenInFull'

const HANDLE = 44 // область нажатия, сам кружок меньше
const EDGE = 18 // ручка не уходит за край сцены, даже если угол вещи ушёл

// Рамка выбранной вещи и ручка на её правом нижнем углу: тянуть и крутить одним пальцем.
// frame — видимая часть вещи (geometry.js) в пикселях сцены, stage — { width, height } сцены
export default function SelectionFrame({ frame, stage, onHandleDown }) {
  const a = (frame.rotate * Math.PI) / 180
  const [w, h] = [frame.width / 2, frame.height / 2]
  const inside = (v, size) => Math.max(EDGE, Math.min(size - EDGE, v))
  const x = inside(frame.x + w * Math.cos(a) - h * Math.sin(a), stage.width)
  const y = inside(frame.y + w * Math.sin(a) + h * Math.cos(a), stage.height)
  return (
    <>
      <Box
        data-testid="selection"
        style={{ left: frame.x - w, top: frame.y - h, width: frame.width, height: frame.height, transform: `rotate(${frame.rotate}deg)` }}
        sx={{ position: 'absolute', border: '1.5px solid', borderColor: 'primary.main', borderRadius: '6px', pointerEvents: 'none' }}
      />
      <Box
        data-testid="selection-handle"
        aria-hidden
        onPointerDown={onHandleDown}
        style={{ left: x - HANDLE / 2, top: y - HANDLE / 2 }}
        sx={{ position: 'absolute', width: HANDLE, height: HANDLE, display: 'grid', placeItems: 'center', cursor: 'nwse-resize', touchAction: 'none' }}
      >
        <Box sx={{ width: 28, height: 28, display: 'grid', placeItems: 'center', borderRadius: '50%', bgcolor: 'primary.main', color: 'primary.contrastText', border: '2px solid', borderColor: 'background.paper' }}>
          <OpenInFullIcon fontSize="inherit" sx={{ transform: 'rotate(90deg)' }} />
        </Box>
      </Box>
    </>
  )
}
