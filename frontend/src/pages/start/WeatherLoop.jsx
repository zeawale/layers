import { useEffect, useRef, useState } from 'react'
import { Box, useMediaQuery } from '@mui/material'

const POSTER = '/welcome/layers-weather-poster.webp'

// Анимация приветствия: вещи меняются вместе с погодой. Фон страницы вшит в видео.
// Вместо видео — постер, если анимации выключены в системе или браузер не дал автозапуск
// (iPhone в режиме экономии заряда рисует поверх видео кнопку «Play»)
export default function WeatherLoop({ sx }) {
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [blocked, setBlocked] = useState(false)
  const ref = useRef(null)
  const still = reduced || blocked

  useEffect(() => {
    const video = ref.current
    if (!video) return
    // React не всегда ставит muted до автозапуска, а со звуком браузер видео не запустит
    video.muted = true
    video.play().catch((err) => {
      if (err.name === 'NotAllowedError') setBlocked(true)
    })
  }, [still])

  if (still) return <Box component="img" src={POSTER} alt="" sx={sx} />

  return (
    <Box
      component="video"
      ref={ref}
      src="/welcome/layers-weather.mp4"
      poster={POSTER}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      aria-hidden
      sx={{ ...sx, pointerEvents: 'none' }}
    />
  )
}
