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
      const tail = smooth([
        [CX + rx * 0.4, top + 3], [CX + rx + 12, top + 8], [CX + rx + 15, HEAD_Y + 10], [CX + rx + 12, chin + 14],
        [CX + rx + 13, SHOULDER_Y + 22], [CX + rx + 9, SHOULDER_Y + 36], [CX + rx + 5, SHOULDER_Y + 18],
        [CX + rx + 4, chin + 6], [CX + rx + 3, HEAD_Y], [CX + rx * 0.2, top + 9],
      ])
      const tailLines = [0.35, 0.65].map((f) => smooth([
        [CX + rx + lerp(3, 12, f), top + 10], [CX + rx + lerp(4, 14, f), HEAD_Y + 10], [CX + rx + lerp(4, 11, f), chin + 12], [CX + rx + lerp(6, 11, f), SHOULDER_Y + 26],
      ], false)).join(' ')
      return merge(
        { behind: tail, lines: { behind: tailLines } },
        asFront(cap({ rx, ry, vol: 3, brow: -ry * 0.05, line: 0.62 })),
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
      // Коса из-за уха через правое плечо: звенья-листья внахлёст, наклон чередуется
      const path = (t) => [CX + rx - 1 + 9 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2) - 2 * t, chin - 6 + t * 80]
      const links = range(14).map((i) => {
        const t = i / 13
        const [cx, cy] = path(t)
        const s = i % 2 ? 1 : -1
        return { cx: cx + s * 1.6, cy, tilt: s * 0.55, a: 6.4 - t * 1.6, b: 4.4 - t * 0.9 }
      })
      const leaf = ({ cx, cy, tilt, a, b }) => smooth(range(10).map((j) => {
        const u = (j / 10) * Math.PI * 2
        const x = a * Math.cos(u) * (1 - 0.25 * Math.sin(u)), y = b * Math.sin(u)
        return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)]
      }))
      const last = links[links.length - 1]
      const tip = smooth([[last.cx - 2.5, last.cy + 3], [last.cx + 2.5, last.cy + 3], [last.cx + 3.5, last.cy + 13], [last.cx, last.cy + 17], [last.cx - 3.5, last.cy + 13]])
      const strokes = links.map(({ cx, cy, tilt, a }) =>
        `M${(cx - a * 0.6 * Math.cos(tilt)).toFixed(1)},${(cy - a * 0.6 * Math.sin(tilt)).toFixed(1)} L${(cx + a * 0.6 * Math.cos(tilt)).toFixed(1)},${(cy + a * 0.6 * Math.sin(tilt)).toFixed(1)}`,
      ).join(' ')
      return merge(
        { behind: smooth([[CX - rx - 4, HEAD_Y], [CX, top - 5], [CX + rx + 4, HEAD_Y], [CX + rx + 2, chin], [CX - rx - 2, chin]]) },
        { braid: [...links.map(leaf), tip], lines: { braid: strokes } },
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
    ponytail: SHOULDER_Y + 36, braid: HEAD_Y + m.headRy + 88, bob: HEAD_Y + m.headRy + 8,
  }
  return bottoms[hair] ?? HEAD_Y + m.headRy
}
