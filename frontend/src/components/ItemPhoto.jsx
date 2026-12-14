import { useState } from 'react'
import { Box } from '@mui/material'
import CheckroomOutlined from '@mui/icons-material/CheckroomOutlined'

// Квадратное фото вещи: в сетке, на карточке вещи и миниатюрой в форме.
// Нет фото или оно не загрузилось — иконка вешалки. children — поверх фото (галочка, спиннер).
// whole — вещь целиком, без обрезки по плитке: у длинных брюк и платьев не пропадает низ (HANDBOOK 8).
// position — какую часть фото оставить в квадрате, если обрезаем; sx — размер, скругление и фон под место
export default function ItemPhoto({ src, whole = false, position = 'center', children, sx }) {
  const [failed, setFailed] = useState(false)
  // Новое фото (замена в форме) — пробуем показать заново
  const [prevSrc, setPrevSrc] = useState(src)
  if (src !== prevSrc) {
    setPrevSrc(src)
    setFailed(false)
  }
  return (
    <Box
      sx={{
        position: 'relative',
        aspectRatio: '1 / 1',
        flexShrink: 0,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'text.disabled', // иконка-заглушка, не текст
        ...sx,
      }}
    >
      {src && !failed ? (
        <Box
          component="img"
          src={src}
          alt=""
          onError={() => setFailed(true)}
          sx={{
            width: '100%',
            height: '100%',
            display: 'block',
            ...(whole ? { objectFit: 'contain', p: '8%', boxSizing: 'border-box' } : { objectFit: 'cover', objectPosition: position }),
          }}
        />
      ) : (
        <CheckroomOutlined fontSize="large" />
      )}
      {children}
    </Box>
  )
}
