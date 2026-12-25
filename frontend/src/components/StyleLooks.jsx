import { useEffect, useRef, useState } from 'react'
import { Box } from '@mui/material'
import { alpha, keyframes } from '@mui/material/styles'

// Анимация экрана «Собираем твой первый комплект»: одна девушка, образы только выбранных стилей.
// styles — [{ value, label }] в порядке показа, без label плашка не видна. Один стиль — образ не меняется, по нему проходит свет.
// Картинки: /today/looks/<value>.webp, в каждой три карточки в ряд (см. CARDS.at)
const W = 260
const H = 242
const SHEET = [330, 216]
const HOLD = 650 // образ стоит, мс
const SWAP = 550 // образ меняется, мс. HOLD + SWAP подогнаны под 2,8 с экрана (STEP_MS в Today.jsx)
const REST = 1500 // один стиль: пауза между проходами света
const BAND = 36 // мягкая граница смены, px

const CARDS = [
  { x: 8, y: 52, w: 98, h: 132, r: -7, rad: 20, at: 134, delay: 0 },
  { x: 154, y: 52, w: 98, h: 132, r: 7, rad: 20, at: 232, delay: -1.8 },
  { x: 63, y: 5, w: 134, h: 216, r: 0, rad: 24, at: 0, main: true },
]
const STARS = [[88, 62, 9], [172, 80, 11], [80, 104, 7], [181, 122, 9], [86, 146, 11], [174, 166, 8]]

const sway = keyframes`
  0%, 100% { transform: rotate(calc(var(--r) - .5deg)) translateY(-1.2px) }
  50% { transform: rotate(calc(var(--r) + .5deg)) translateY(1.2px) }`
// Новый образ открывается сверху вниз; --y — место карточки, чтобы граница шла по всем трём одной линией
const reveal = keyframes`
  from { -webkit-mask-position: 0 calc(-${H + BAND}px - var(--y)); mask-position: 0 calc(-${H + BAND}px - var(--y)) }
  to { -webkit-mask-position: 0 calc(0px - var(--y)); mask-position: 0 calc(0px - var(--y)) }`
// Свет загорается ниже лица, чтобы оно не мерцало
const beam = (peak) => keyframes`
  0% { transform: translateY(-${BAND}px) }
  0%, 30% { opacity: 0 }
  46%, 70% { opacity: ${peak} }
  100% { transform: translateY(${H}px); opacity: 0 }`
const BEAM = beam(0.55)
const BEAM_WARM = beam(0.01)
const star = keyframes`
  0%, 100% { transform: scale(0) rotate(0deg) }
  50% { transform: scale(1) rotate(25deg) }`
const textOut = keyframes`to { transform: translateY(-15px); opacity: 0 }`
const textIn = keyframes`from { transform: translateY(15px); opacity: 0 }`

const EASE = 'cubic-bezier(.45,.1,.55,.9)'
const src = (value) => `/today/looks/${value}.webp`
const cache = new Map()
const load = (value) => {
  if (!cache.has(value)) {
    const img = new Image()
    img.src = src(value)
    // Картинка не пришла — забываем её, чтобы в следующий раз попробовать снова
    cache.set(value, img.decode().then(() => true, () => { cache.delete(value); return false }))
  }
  return cache.get(value)
}

// Позвать на онбординге, как только стиль отмечен: к экрану сборки образы уже загружены
export const preloadLooks = (values) => values.forEach(load)

const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

export default function StyleLooks({ styles, sx }) {
  const [ready, setReady] = useState([]) // значения загруженных стилей
  const [step, setStep] = useState({ n: 0, cur: null, prev: null }) // n — номер смены, перезапускает анимации
  const [width, setWidth] = useState(null)
  const [lost, setLost] = useState(0) // сколько картинок не загрузилось
  const label = useRef(null)
  const key = styles.map((s) => s.value).join()

  useEffect(() => {
    let active = true
    setReady([])
    setLost(0)
    setStep({ n: 0, cur: null, prev: null })
    styles.forEach((s) => load(s.value).then((ok) => {
      if (!active) return
      if (ok) setReady((r) => [...r, s.value])
      else setLost((x) => x + 1)
    }))
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- состав круга определяет key
  }, [key])

  // Круг: следующий по порядку из уже загруженных. Незагруженный пропускаем и подхватываем, когда придёт
  useEffect(() => {
    const ring = styles.map((s) => s.value).filter((v) => ready.includes(v))
    if (!ring.length) return
    if (!step.cur) {
      setStep({ n: 0, cur: ring[0], prev: null })
      return
    }
    if (still()) return
    const next = ring[(ring.indexOf(step.cur) + 1) % ring.length]
    const wait = (step.n ? SWAP : 0) + (next === step.cur && step.n ? REST : HOLD)
    const id = setTimeout(() => setStep((s) => ({ n: s.n + 1, cur: next, prev: s.cur })), wait)
    return () => clearTimeout(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- styles входит через key
  }, [key, ready, step])

  const { n, cur, prev } = step
  const swap = n > 0 && prev !== cur
  // Репетиция: первый образ один раз сменяется сам собой, свет и искры почти прозрачны. Глазом не видно,
  // но маску браузер готовит до 0,2 с — без репетиции первая настоящая смена замирала бы
  const warm = n === 0 && Boolean(cur) && !still()
  const name = (v) => styles.find((s) => s.value === v)?.label
  const text = name(cur)

  // Ширина плашки — по тексту: перемеряем, когда сменилась подпись и когда догрузился шрифт
  useEffect(() => {
    let active = true
    const measure = () => active && label.current && setWidth(label.current.offsetWidth)
    measure()
    document.fonts?.ready.then(measure)
    return () => { active = false }
  }, [text])

  const pic = (c, v) => ({
    position: 'absolute', inset: 0,
    backgroundImage: `url(${src(v)})`, backgroundSize: `${SHEET[0]}px ${SHEET[1]}px`, backgroundPosition: `-${c.at}px 0`,
  })
  const mask = `linear-gradient(black ${H}px, transparent ${H + BAND}px)`

  // Не пришла ни одна картинка — прежний коллаж вместо пустых карточек
  if (styles.length > 0 && lost === styles.length) {
    return <Box component="img" src="/today/first-outfit.png" alt="" sx={{ display: 'block', width: W, height: H, ...sx }} />
  }

  return (
    <Box aria-hidden sx={{ position: 'relative', width: W, height: H, ...sx }}>
      {CARDS.map((c) => (
        <Box
          key={c.at}
          style={{ '--r': `${c.r}deg`, '--y': `${c.y}px` }}
          sx={{
            position: 'absolute', left: c.x, top: c.y, width: c.w, height: c.h, borderRadius: `${c.rad}px`,
            overflow: 'hidden', bgcolor: 'look.card', transform: 'rotate(var(--r))',
            boxShadow: c.main ? (t) => t.custom.lookShadow : 'none',
            '@media (prefers-reduced-motion: no-preference)': c.main ? {} : { animation: `${sway} 3.6s ease-in-out ${c.delay}s infinite` },
          }}
        >
          {(swap || warm) && <Box sx={pic(c, swap ? prev : cur)} />}
          {cur && (
            <Box
              key={swap ? `${n}-${cur}` : cur}
              sx={{
                ...pic(c, cur),
                ...((swap || warm) && {
                  WebkitMaskImage: mask, maskImage: mask,
                  WebkitMaskSize: `100% ${H + BAND}px`, maskSize: `100% ${H + BAND}px`,
                  WebkitMaskRepeat: 'no-repeat', maskRepeat: 'no-repeat',
                  animation: `${reveal} ${SWAP}ms ${EASE} both`,
                }),
              }}
            />
          )}
          {c.main && (n > 0 || warm) && (
            <Box
              key={`beam-${n}`}
              sx={{
                position: 'absolute', left: 0, right: 0, top: -c.y, height: BAND, opacity: 0,
                background: ({ palette: { look } }) => `linear-gradient(${alpha(look.beam, 0)}, ${look.beam} 55%, ${alpha(look.beam, 0)})`,
                animation: `${warm ? BEAM_WARM : BEAM} ${swap || warm ? SWAP : SWAP * 1.8}ms ${EASE} both`,
              }}
            />
          )}
        </Box>
      ))}

      {(n > 0 || warm) && STARS.map(([x, y, s], i) => (
        <Box
          key={`${n}-${i}`} component="svg" viewBox="-10 -10 20 20"
          sx={{
            position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, color: 'gold.main', transform: 'scale(0)', opacity: warm ? 0.01 : 1,
            animation: `${star} 420ms ease-in-out ${(y / H) * SWAP * (swap || warm ? 1 : 1.8)}ms`,
          }}
        >
          <path fill="currentColor" d="M0-10 2-2 10 0 2 2 0 10-2 2-10 0-2-2z" />
        </Box>
      ))}

      {text && (
        <Box
          style={{ width: width ? width + 32 : undefined }}
          sx={{
            position: 'absolute', left: '50%', top: 205, height: 31, px: 2, borderRadius: 999, transform: 'translateX(-50%)',
            bgcolor: 'background.paper', color: 'text.primary', boxShadow: (t) => t.custom.lookLabelShadow, overflow: 'hidden',
            typography: 'lookLabel', whiteSpace: 'nowrap', textAlign: 'center',
            transition: `width ${SWAP}ms ease-in-out`,
          }}
        >
          {swap && (
            <Box key={`out-${n}`} component="span" sx={{ position: 'absolute', left: '50%', ml: '-100px', width: 200, animation: `${textOut} 250ms ease-in both` }}>
              {name(prev)}
            </Box>
          )}
          <Box key={`in-${cur}`} component="span" ref={label} sx={{ display: 'inline-block', mx: '-50px', ...(swap && { animation: `${textIn} 300ms ease-out 200ms both` }) }}>
            {text}
          </Box>
        </Box>
      )}
    </Box>
  )
}
