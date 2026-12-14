// Причёски для фигуры (HANDBOOK 8, «Фигуру и причёски рисуем сами»): свои контуры в координатах viewBox 200×480.
// Каждая причёска — слои:
//   behind — масса волос за телом (затылок, длина за спиной, хвост, пучок);
//   back   — пряди спереди, поверх плеч и одежды, по бокам лица;
//   front  — поверх головы: макушка с пробором, чёлка;
//   braid  — коса через плечо.
// Слой — контур или список контуров. lines — пряди-штрихи для каждого слоя: рисуются поверх заливки, дают фактуру.
// Строятся от размера головы, поэтому садятся и на мужскую, и на женскую голову
import { CX, HEAD_Y, measure, SHOULDER_Y, smooth } from './shapes.js'

const lerp = (a, b, t) => a + (b - a) * t
const range = (n) => Array.from({ length: n }, (_, i) => i)

// Значение профиля [[y, x], …] в точке y: линейно между соседними опорами
function profile(stops, y) {
  if (y <= stops[0][0]) return stops[0][1]
  for (let i = 1; i < stops.length; i++) {
    const [y1, x1] = stops[i]
    const [y0, x0] = stops[i - 1]
    if (y <= y1) return lerp(x0, x1, (y - y0) / (y1 - y0))
  }
  return stops[stops.length - 1][1]
}

// Волна: от start вниз нарастает (у лица волосы гладкие), n — сколько полуволн до низа
function waver({ start, end, amp, n, phase = 0 }) {
  return (y) => {
    if (!amp || y <= start) return 0
    const t = (y - start) / (end - start)
    return amp * Math.min(1, t * 3) * Math.sin((t * n + phase) * Math.PI)
  }
}

const STEPS = 12

// Прядь одной стороны (k = 1 — справа, −1 — слева) между inner и outer — профилями отступа от центра.
// tips — кончики внизу: [доля от внешнего края к внутреннему, сдвиг по y]
function lock(k, { y0, y1, inner, outer, wave, tips }) {
  const ys = range(STEPS + 1).map((i) => lerp(y0, y1, i / STEPS))
  const at = (stops, y, f = 0) => [CX + k * (profile(stops, y) + wave(y) + f), y]
  const outerPts = ys.map((y) => at(outer, y))
  const innerPts = ys.map((y) => at(inner, y)).reverse()
  const xo = profile(outer, y1) + wave(y1)
  const xi = profile(inner, y1) + wave(y1)
  const tipPts = tips.map(([f, dy]) => [CX + k * lerp(xo, xi, f), y1 + dy])
  const d = smooth([...outerPts, ...tipPts, ...innerPts])
  // Штрихи — линии между краями, заканчиваются чуть выше кончиков
  const lines = [0.22, 0.5, 0.78].map((f, i) => {
    const end = y1 - 6 + i * 3
    const pts = range(9).map((j) => {
      const y = lerp(y0 + 4, end, j / 8)
      return [CX + k * (lerp(profile(inner, y), profile(outer, y), f) + wave(y)), y]
    })
    return smooth(pts, false)
  })
  return { d, lines: lines.join(' ') }
}

// Масса за спиной: от макушки вниз до bottom, обе стороны одним контуром; у сторон свои волны
function mass({ top, outer, y1, waveR, waveL, tips }) {
  const ys = range(STEPS + 1).map((i) => lerp(HEAD_Y - 6, y1, i / STEPS))
  const right = ys.map((y) => [CX + profile(outer, y) + waveR(y), y])
  const left = ys.map((y) => [CX - profile(outer, y) - waveL(y), y]).reverse()
  const xr = profile(outer, y1) + waveR(y1)
  const xl = -(profile(outer, y1) + waveL(y1))
  const bottom = tips.map(([f, dy]) => [lerp(CX + xr, CX + xl, f), y1 + dy])
  const crown = [
    [CX - profile(outer, HEAD_Y - 6) * 0.82, top + 8],
    [CX, top],
    [CX + profile(outer, HEAD_Y - 6) * 0.82, top + 8],
  ]
  return smooth([...right, ...bottom, ...left, ...crown])
}

// Макушка: снаружи — по черепу от виска к виску, изнутри — линия роста волос над лбом.
// vol — объём над головой, brow — докуда волосы спускаются у виска (от центра головы),
// line — высота линии роста над лбом по центру (доля ry вверх от центра головы),
// part — пробор посередине: рисуется линией цвета кожи (FigureView, слой part)
function cap({ rx, ry, vol, brow, line, part = false }) {
  const top = HEAD_Y - ry
  const side = (k) => [
    [CX + k * (rx + 1.5), HEAD_Y + brow],
    [CX + k * (rx + 3.5), HEAD_Y + brow - 7],
    [CX + k * (rx + 3), HEAD_Y - ry * 0.55],
    [CX + k * rx * 0.62, top - vol + 1.5],
  ]
  const hairline = (k) => [
    [CX + k * (rx - 3.5), HEAD_Y - ry * 0.25],
    [CX + k * rx * 0.55, HEAD_Y - ry * (line - 0.12)],
  ]
  const pts = [
    ...side(-1),
    [CX, top - vol],
    ...side(1).reverse(),
    [CX + rx - 2.5, HEAD_Y + brow - 4],
    ...hairline(1),
    [CX, HEAD_Y - ry * line],
    ...hairline(-1).reverse(),
    [CX - rx + 2.5, HEAD_Y + brow - 4],
  ]
  // Штрихи — от макушки к вискам, по обе стороны
  const lines = [-1, 1].flatMap((k) => [0.35, 0.7].map((f) => smooth([
    [CX + k * 2, lerp(top - vol + 2, HEAD_Y - ry * line, 0.3)],
    [CX + k * lerp(rx * 0.4, rx * 0.6, f), lerp(top - vol + 2, HEAD_Y - ry * line, f) - 1],
    [CX + k * lerp(rx + 2, rx - 2, f), HEAD_Y - ry * 0.35],
    [CX + k * lerp(rx + 2.5, rx - 2, f), HEAD_Y + brow - 4],
  ], false)))
  return {
    d: smooth(pts),
    lines: lines.join(' '),
    part: part ? `M${CX},${top - vol + 2.5} Q${CX + 0.6},${lerp(top, HEAD_Y - ry * line, 0.5)} ${CX},${HEAD_Y - ry * line + 0.5}` : undefined,
  }
}

// Чёлка: прямая или косая полоса по лбу до fringeY; tilt — насколько ниже с одной стороны
function fringe({ rx, ry, fringeY, tilt = 0 }) {
  const top = HEAD_Y - ry
  const pts = [
    [CX - rx - 1, HEAD_Y - ry * 0.35],
    [CX - rx * 0.6, top + 2],
    [CX + rx * 0.6, top + 2],
    [CX + rx + 1, HEAD_Y - ry * 0.35],
    [CX + rx - 1, fringeY + tilt + 1],
    [CX + rx * 0.5, fringeY + tilt * 0.75 - 1.5],
    [CX + rx * 0.15, fringeY + tilt * 0.5 + 1],
    [CX - rx * 0.25, fringeY + tilt * 0.25 - 1.5],
    [CX - rx * 0.6, fringeY + 1],
    [CX - rx + 1, fringeY - 1],
  ]
  const lines = [-0.55, -0.2, 0.15, 0.5].map((f) =>
    smooth([[CX + f * rx * 0.9, top + 4], [CX + f * rx, lerp(top, fringeY, 0.55)], [CX + f * rx * 1.05, fringeY - 2]], false),
  )
  return { d: smooth(pts), lines: lines.join(' ') }
}

// Длинные волосы до y1: масса за спиной и пряди по бокам лица, поверх плеч.
// spread — отступ от центра у кончиков, amp/n — волны, flip — кончики подкручены наружу (удлинённое каре)
function flowing(m, { y1, spread, amp = 0, n = 2.5, vol = 4, tips = 'soft' }) {
  const { headRx: rx, headRy: ry, neck } = m
  const chin = HEAD_Y + ry
  const waveR = waver({ start: chin, end: y1, amp, n })
  const waveL = waver({ start: chin, end: y1, amp, n, phase: 0.35 })
  const outer = [[HEAD_Y - ry * 0.4, rx + 4], [HEAD_Y, rx + 6], [chin, rx + 7], [SHOULDER_Y, Math.max(rx + 10, spread - 4)], [y1, spread]]
  const inner = [[HEAD_Y - ry * 0.4, rx - 3], [chin - 4, rx - 2], [SHOULDER_Y, neck + 5], [y1, neck + 7]]
  const tipSet = tips === 'blunt'
    ? [[0.15, 1], [0.5, 2], [0.85, 1]]
    : [[0.12, 3], [0.3, -3], [0.5, 4], [0.7, -2], [0.88, 2]]
  const right = lock(1, { y0: HEAD_Y - ry * 0.4, y1, inner, outer, wave: waveR, tips: tipSet })
  const left = lock(-1, { y0: HEAD_Y - ry * 0.4, y1, inner, outer, wave: waveL, tips: tipSet })
  const back = mass({
    top: HEAD_Y - ry - vol - 1,
    outer: outer.map(([y, x]) => [y, x + 3]),
    y1: y1 - 4,
    waveR,
    waveL,
    tips: [[0.1, 2], [0.3, -4], [0.5, 3], [0.7, -4], [0.9, 2]],
  })
  return {
    behind: back,
    back: `${right.d} ${left.d}`,
    lines: { back: `${right.lines} ${left.lines}` },
  }
}

// Кудри: контур из кружков-завитков по краю массы
function curls(points, r) {
  return points
    .map(([cx, cy], i) => {
      const rr = r * (0.85 + 0.3 * ((i * 7) % 5) / 4)
      return `M${(cx + rr).toFixed(1)},${cy.toFixed(1)} a${rr.toFixed(1)},${rr.toFixed(1)} 0 1,0 ${(-2 * rr).toFixed(1)},0 a${rr.toFixed(1)},${rr.toFixed(1)} 0 1,0 ${(2 * rr).toFixed(1)},0 `
    })
    .join('')
}

function curlStrokes(points, r) {
  return points
    .map(([cx, cy], i) => {
      const s = i % 2 ? 1 : -1
      return `M${(cx - r * 0.5).toFixed(1)},${(cy + r * 0.1).toFixed(1)} q${(r * 0.5).toFixed(1)},${(s * r * 0.6).toFixed(1)} ${(r).toFixed(1)},0`
    })
    .join(' ')
}

// Точка на плавной кривой через points (Catmull-Rom), t — от 0 до 1
function along(points, t) {
  const n = points.length - 1
  const i = Math.min(n - 1, Math.floor(t * n))
  const u = t * n - i
  const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(n, i + 2)]]
  const c = (k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u * u * u)
  return [c(0), c(1)]
}

// Прядь-лента вдоль кривой: width(t) — полная ширина, edge(t, k) — добавка к краю k (−1 левый, 1 правый),
// например волнистость. Возвращает контур и at(t, f) — точку поперёк ленты (f от −1 до 1)
function ribbon(points, width, edge = () => 0, steps = 40) {
  const at = (t, f) => {
    const [x, y] = along(points, t)
    const [x2, y2] = along(points, Math.min(1, t + 0.01))
    const [x1, y1] = along(points, Math.max(0, t - 0.01))
    const len = Math.hypot(x2 - x1, y2 - y1) || 1
    const nx = -(y2 - y1) / len
    const ny = (x2 - x1) / len
    const half = (width(t) / 2) * Math.abs(f) + (f ? edge(t, Math.sign(f)) : 0)
    return [x + nx * half * Math.sign(f), y + ny * half * Math.sign(f)]
  }
  const ts = range(steps + 1).map((i) => i / steps)
  return { d: smooth([...ts.map((t) => at(t, 1)), ...ts.reverse().map((t) => at(t, -1))]), at }
}

export function hairShapes(hair, figure) {
  const m = measure(figure)
  const { headRx: rx, headRy: ry } = m
  const top = HEAD_Y - ry
  const chin = HEAD_Y + ry
  const merge = (...parts) => {
    const out = { lines: {} }
    for (const p of parts) {
      for (const [k, v] of Object.entries(p)) {
        if (k === 'lines') {
          for (const [lk, lv] of Object.entries(v)) out.lines[lk] = out.lines[lk] ? `${out.lines[lk]} ${lv}` : lv
        } else {
          // Части одного слоя — отдельными контурами: сложенные в один путь, они вырезали бы друг в друге дыры
          out[k] = [...(out[k] ?? []), ...[v].flat()]
        }
      }
    }
    return out
  }
  const asFront = (c) => ({ front: c.d, lines: { front: c.lines }, ...(c.part && { part: c.part }) })

  switch (hair) {
    case 'buzz':
      return asFront(cap({ rx, ry, vol: 1, brow: -ry * 0.2, line: 0.62 }))
    case 'short':
      return merge(
        asFront(cap({ rx, ry, vol: 6, brow: -ry * 0.1, line: 0.58 })),
        asFront(fringe({ rx, ry, fringeY: HEAD_Y - ry * 0.5, tilt: 3 })),
      )
    case 'pixie':
      return merge(
        { behind: smooth([[CX - rx - 3, HEAD_Y + 2], [CX - rx - 2, top + 2], [CX, top - 6], [CX + rx + 2, top + 2], [CX + rx + 3, HEAD_Y + 2], [CX + rx, HEAD_Y + 9], [CX - rx, HEAD_Y + 9]]) },
        asFront(cap({ rx, ry, vol: 7, brow: -ry * 0.05, line: 0.5 })),
        asFront(fringe({ rx, ry, fringeY: HEAD_Y - ry * 0.32, tilt: 6 })),
      )
    case 'bob': {
      // Каре до подбородка: шире всего у скул, кончики подвёрнуты к шее
      const y1 = chin + 5
      const back = smooth([
        [CX - rx - 6, HEAD_Y - 6], [CX - rx - 3, top + 3], [CX, top - 6], [CX + rx + 3, top + 3], [CX + rx + 6, HEAD_Y - 6],
        [CX + rx + 8, chin - 8], [CX + rx + 6, y1 - 1], [CX + rx, y1 + 2], [CX, y1], [CX - rx, y1 + 2], [CX - rx - 6, y1 - 1], [CX - rx - 8, chin - 8],
      ])
      const side = (k) => smooth([
        [CX + k * (rx - 3), HEAD_Y - ry * 0.3], [CX + k * (rx + 5), HEAD_Y - 6], [CX + k * (rx + 7.5), chin - 8],
        [CX + k * (rx + 5.5), y1], [CX + k * (rx + 1), y1 + 2], [CX + k * (rx - 2.5), y1 - 1], [CX + k * (rx - 3), chin - 6], [CX + k * (rx - 3.5), HEAD_Y + 4],
      ])
      const sideLines = (k) => [0.3, 0.65].map((f) => smooth([
        [CX + k * lerp(rx - 2, rx + 4, f), HEAD_Y - ry * 0.2], [CX + k * lerp(rx - 2, rx + 7, f), chin - 8], [CX + k * lerp(rx - 1, rx + 4, f), y1],
      ], false)).join(' ')
      return merge(
        { behind: back, back: [side(1), side(-1)], lines: { back: `${sideLines(1)} ${sideLines(-1)}` } },
        asFront(cap({ rx, ry, vol: 5, brow: ry * 0.35, line: 0.55 })),
        asFront(fringe({ rx, ry, fringeY: HEAD_Y - ry * 0.3 })),
      )
    }
    case 'lob':
      return merge(
        flowing(m, { y1: SHOULDER_Y + 12, spread: rx + 13, amp: 1.5, n: 1.2, tips: 'blunt' }),
        asFront(cap({ rx, ry, vol: 5, brow: ry * 0.45, line: 0.6, part: true })),
      )
    case 'long':
      return merge(
        flowing(m, { y1: SHOULDER_Y + 66, spread: rx + 12, amp: 1, n: 1.5 }),
        asFront(cap({ rx, ry, vol: 4, brow: ry * 0.5, line: 0.62, part: true })),
      )
    case 'wavy':
      return merge(
        flowing(m, { y1: SHOULDER_Y + 60, spread: rx + 17, amp: 4.5, n: 3.2, vol: 6 }),
        asFront(cap({ rx, ry, vol: 6, brow: ry * 0.5, line: 0.62, part: true })),
      )
    case 'curly': {
      // Облако кудрей: плотные завитки внахлёст по краю массы вокруг головы и до плеч
      const ring = range(19).map((i) => {
        const a = Math.PI * (0.8 + (1.4 * i) / 18)
        return [CX + Math.cos(a) * (rx + 7), HEAD_Y + 2 + Math.sin(a) * (ry + 7)]
      })
      const lower = range(4).flatMap((i) => [[CX + rx + 9 - i * 0.5, chin + 4 + i * 7], [CX - rx - 9 + i * 0.5, chin + 4 + i * 7]])
      const cloud = [...ring, ...lower]
      const crown = range(6).map((i) => [CX - rx * 0.75 + (i * rx * 1.5) / 5, top + 2 + (i % 2) * 2.5])
      const fill = smooth([[CX - rx - 10, HEAD_Y], [CX - rx - 6, top], [CX, top - 8], [CX + rx + 6, top], [CX + rx + 10, HEAD_Y], [CX + rx + 9, chin + 26], [CX - rx - 9, chin + 26]])
      return {
        behind: [fill, curls(cloud, 8.5)],
        front: [curls(crown, 6)],
        lines: { behind: curlStrokes(cloud, 6), front: curlStrokes(crown, 4.5) },
      }
    }
    case 'ponytail': {
      // Высокий хвост: собран на макушке справа, пышный у основания, дугой уходит вправо и вниз за плечо.
      // Голова гладко зачёсана назад, у основания хвоста — бугорок собранных волос
      const tail = ribbon(
        [[CX + rx * 0.3, top + 3], [CX + rx + 4, top - 2], [CX + rx + 12, top + 12], [CX + rx + 13, chin - 2], [CX + rx + 9, SHOULDER_Y - 6], [CX + rx + 11, SHOULDER_Y + 16]],
        (t) => (t < 0.12 ? lerp(7, 13, t / 0.12) : t < 0.4 ? lerp(13, 15, (t - 0.12) / 0.28) : lerp(15, 1.5, ((t - 0.4) / 0.6) ** 1.3)),
        (t, k) => 0.9 * Math.sin(t * Math.PI * 4 + (k > 0 ? 0 : 1.6)) * t,
      )
      const tailLines = [-0.6, -0.15, 0.3, 0.7].map((f) => smooth(range(9).map((i) => tail.at(0.06 + (i / 8) * (0.88 - Math.abs(f) * 0.25), f)), false)).join(' ')
      const knot = smooth([[CX + rx * 0.05, top + 1], [CX + rx * 0.4, top - 4.5], [CX + rx * 0.85, top - 2.5], [CX + rx * 0.95, top + 4], [CX + rx * 0.4, top + 4]])
      return merge(
        // Затылок чуть шире головы — гладкие волосы видны у висков и за ушами
        { behind: [smooth([[CX - rx - 3, HEAD_Y + 6], [CX - rx - 3, top + 6], [CX, top - 3], [CX + rx + 3, top + 6], [CX + rx + 3, HEAD_Y + 6], [CX, HEAD_Y + 10]]), tail.d], lines: { behind: tailLines } },
        asFront(cap({ rx, ry, vol: 3, brow: ry * 0.05, line: 0.62 })),
        { front: knot, lines: { front: smooth([[CX + rx * 0.2, top + 1], [CX + rx * 0.5, top - 2.5], [CX + rx * 0.85, top - 0.5]], false) } },
      )
    }
    case 'bun': {
      const r = 10
      const bun = `M${CX + r},${top - 7} a${r},${r - 1} 0 1,0 ${-2 * r},0 a${r},${r - 1} 0 1,0 ${2 * r},0`
      const swirl = `M${CX - 6},${top - 9} q6,-6 11,0 M${CX - 7},${top - 4} q7,-5 13,1 M${CX - 4},${top - 13} q4,-2 8,1`
      return merge(
        { behind: bun, lines: { behind: swirl } },
        asFront(cap({ rx, ry, vol: 3, brow: -ry * 0.05, line: 0.62 })),
      )
    }
    case 'braid': {
      // Коса через правое плечо: справа волосы собраны от виска, коса — сплошная лента с выпуклыми
      // звеньями поочерёдно слева и справа и косыми прядями-ёлочкой; на конце резинка и кисточка
      const n = 8
      const route = [[CX + rx + 3, chin - 6], [CX + rx + 8, chin + 8], [CX + rx + 7, SHOULDER_Y + 6], [CX + rx + 4, SHOULDER_Y + 30], [CX + rx + 3, SHOULDER_Y + 40]]
      const width = (t) => lerp(12, 7, t)
      // Звено выпирает то слева, то справа: край — полуволны со сдвигом на ползвена
      const edge = (t, k) => 1.6 * Math.abs(Math.sin(Math.PI * (t * n + (k > 0 ? 0.5 : 0))))
      const body = ribbon(route, width, edge, 64)
      const herring = range(n).map((i) => {
        const t0 = i / n
        const t1 = (i + 0.5) / n
        const t2 = (i + 1) / n
        // Прядь от левого края к середине и от правого края к середине, обе наискосок вниз
        const l = smooth([body.at(t0 + 0.01, -0.95), body.at(lerp(t0, t1, 0.6), -0.45), body.at(t1 + 0.02, 0.05)], false)
        const r = smooth([body.at(t1 + 0.01, 0.95), body.at(lerp(t1, t2, 0.6), 0.45), body.at(Math.min(1, t2 + 0.02), -0.05)], false)
        return `${l} ${r}`
      }).join(' ')
      const end = route[route.length - 1]
      const tuft = smooth([[end[0] - 3, end[1] - 1], [end[0] + 3, end[1] - 1], [end[0] + 5, end[1] + 9], [end[0] + 2, end[1] + 7], [end[0], end[1] + 11], [end[0] - 2, end[1] + 7], [end[0] - 5, end[1] + 9]])
      const tie = smooth([[end[0] - 3.5, end[1] - 2.5], [end[0] + 3.5, end[1] - 2.5], [end[0] + 3.5, end[1] + 0.5], [end[0] - 3.5, end[1] + 0.5]])
      // Прядь от правого виска вниз к началу косы — коса растёт из причёски, а не висит отдельно
      const sweep = smooth([
        [CX + rx - 3, HEAD_Y - ry * 0.35], [CX + rx + 4, HEAD_Y - 4], [CX + rx + 7, chin - 10], [CX + rx + 9, chin - 2],
        [CX + rx + 2, chin - 2], [CX + rx - 1, chin - 12], [CX + rx - 2.5, HEAD_Y + 2],
      ])
      return merge(
        { behind: smooth([[CX - rx - 4, HEAD_Y], [CX, top - 5], [CX + rx + 4, HEAD_Y], [CX + rx + 2, chin], [CX - rx - 2, chin]]) },
        { back: sweep, lines: { back: smooth([[CX + rx - 1, HEAD_Y - 6], [CX + rx + 4, HEAD_Y + 4], [CX + rx + 5, chin - 4]], false) } },
        { braid: [body.d, tuft, tie], lines: { braid: herring } },
        asFront(cap({ rx, ry, vol: 4, brow: ry * 0.3, line: 0.62, part: true })),
      )
    }
    default:
      return { lines: {} }
  }
}

// Самая нижняя точка причёски — до неё тянется затенение кончиков
export function hairBottom(hair, figure) {
  const m = measure(figure)
  const bottoms = {
    lob: SHOULDER_Y + 14, long: SHOULDER_Y + 68, wavy: SHOULDER_Y + 64, curly: HEAD_Y + m.headRy + 34,
    ponytail: SHOULDER_Y + 16, braid: SHOULDER_Y + 50, bob: HEAD_Y + m.headRy + 8,
  }
  return bottoms[hair] ?? HEAD_Y + m.headRy
}
