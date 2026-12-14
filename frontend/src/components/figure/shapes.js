// Фигура для конструктора и комплекта дня: силуэт-манекен и причёски (HANDBOOK 8, «Фигуру и причёски рисуем сами»).
// Всё в координатах viewBox 0 0 200 480: центр фигуры — x = 100. Значения полей — API.md, «Фигура»

export const VIEW_W = 200
export const VIEW_H = 480
const CX = 100

// Пропорции. size — ширина (S/M/L), legs — длина ног; голова и торс одинаковые
const BODY = {
  female: { shoulder: 34, waist: 23, hip: 36, chest: 30, neck: 6.5, headRx: 17.5, headRy: 22 },
  male: { shoulder: 41, waist: 31, hip: 32, chest: 36, neck: 8, headRx: 19, headRy: 23 },
}
const SIZE = { s: 0.9, m: 1, l: 1.14 }
const LEGS = { short: 186, normal: 208, long: 230 }

const HEAD_Y = 48
const SHOULDER_Y = 92
const WAIST_Y = 172
const HIP_Y = 206

// Сглаженный путь через точки (Catmull-Rom → кривые Безье)
function smooth(points, closed = true) {
  const p = points
  const n = p.length
  const at = (i) => p[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))]
  let d = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`
  const last = closed ? n : n - 1
  for (let i = 0; i < last; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`
  }
  return closed ? `${d} Z` : d
}

// Правая половина контура (x — отступ от центра) → весь контур зеркалом
function mirrored(right) {
  const left = [...right].reverse().map(([x, y]) => [-x, y])
  return [...right, ...left].map(([x, y]) => [CX + x, y])
}

export function measure({ body = 'female', size = 'm', legs = 'normal' } = {}) {
  const b = BODY[body] ?? BODY.female
  const k = SIZE[size] ?? 1
  const legLen = LEGS[legs] ?? LEGS.normal
  const ankleY = HIP_Y + legLen
  return {
    headRx: b.headRx,
    headRy: b.headRy,
    neck: b.neck * (0.9 + 0.1 * k),
    shoulder: b.shoulder * k,
    chest: b.chest * k,
    waist: b.waist * k,
    hip: b.hip * k,
    crotchY: HIP_Y + 22,
    kneeY: HIP_Y + legLen * 0.5,
    ankleY,
    footY: ankleY + 14,
    handY: HIP_Y + 30,
  }
}

// Силуэт: голова, шея с торсом и ногами одним контуром, руки отдельно — между рукой и телом просвет
export function bodyShapes(figure) {
  const m = measure(figure)
  const thigh = m.hip * 0.52
  const torso = mirrored([
    [m.neck, HEAD_Y + m.headRy - 4],
    [m.neck, SHOULDER_Y - 8],
    [m.shoulder * 0.8, SHOULDER_Y - 3],
    [m.shoulder - 4, SHOULDER_Y + 6],
    [m.chest - 2, SHOULDER_Y + 30],
    [m.waist, WAIST_Y],
    [m.hip, HIP_Y],
    [m.hip - 3, HIP_Y + 40],
    [thigh + 10, m.kneeY],
    [thigh + 3, m.ankleY - 30],
    [thigh, m.ankleY],
    [thigh + 10, m.footY - 3],
    [thigh + 8, m.footY],
    [5, m.footY],
    [5, m.ankleY - 2],
    [7, m.kneeY],
    [3, m.crotchY + 8],
    [0.5, m.crotchY],
  ])
  // У зеркала две точки в центре (промежность) совпадают по x — так ноги не слипаются
  const arm = (side) => {
    const s = side
    const pts = [
      [m.shoulder - 6, SHOULDER_Y],
      [m.shoulder + 4, SHOULDER_Y + 10],
      [m.shoulder + 9, SHOULDER_Y + 60],
      [m.shoulder + 14, m.handY - 18],
      [m.shoulder + 15, m.handY],
      [m.shoulder + 9, m.handY + 8],
      [m.shoulder + 6, m.handY - 18],
      [m.shoulder - 1, SHOULDER_Y + 62],
      [m.shoulder - 7, SHOULDER_Y + 22],
    ].map(([x, y]) => [CX + s * x, y])
    return smooth(pts)
  }
  return {
    head: { cx: CX, cy: HEAD_Y, rx: m.headRx, ry: m.headRy },
    torso: smooth(torso),
    arms: [arm(1), arm(-1)],
  }
}

// Где лежит вещь каждой категории: рамка в долях viewBox. Вещь вписывается в рамку целиком (contain),
// прижата к верху — платье от плеч, брюки от талии. Рамки щедрые: у вещи на вешалке рукава разведены
export function slotBox(category, figure) {
  const m = measure(figure)
  const box = (halfW, top, bottom) => ({ left: CX - halfW, top, width: halfW * 2, height: bottom - top })
  switch (category) {
    case 'outerwear':
      return box(m.shoulder + 22, SHOULDER_Y - 14, HIP_Y + 90)
    case 'top':
      return box(m.shoulder + 18, SHOULDER_Y - 12, HIP_Y + 28)
    case 'dress':
      return box(m.shoulder + 16, SHOULDER_Y - 12, m.ankleY - 10)
    case 'bottom':
      return box(m.hip + 12, WAIST_Y - 6, m.ankleY + 4)
    case 'footwear':
      return box(m.hip + 6, m.ankleY - 22, m.footY + 8)
    case 'accessory':
      return box(m.shoulder + 4, HEAD_Y + m.headRy - 10, SHOULDER_Y + 40)
    default:
      return box(m.shoulder + 18, SHOULDER_Y - 12, HIP_Y + 28)
  }
}

// Порядок слоёв по умолчанию, снизу вверх: обувь под брюками не видна, куртка поверх всего
export const LAYER_ORDER = ['footwear', 'bottom', 'dress', 'top', 'outerwear', 'accessory']

// Причёски: behind — за телом (затылок, хвост, пучок), back — пряди поверх плеч и одежды,
// front — поверх головы (макушка, чёлка), braid — коса через плечо.
// Строятся от размера головы, поэтому садятся и на мужскую, и на женскую голову

export function hairShapes(hair, figure) {
  const { headRx: rx, headRy: ry } = measure(figure)
  const x = (dx) => CX + dx
  const top = HEAD_Y - ry
  // Шапка волос по верху головы: от висков через макушку; depth — толщина над головой, brow — до какой высоты спускается
  const cap = (depth, brow, fringe = 0) =>
    `M${x(-rx - 1.5)},${HEAD_Y + brow} C${x(-rx - 3)},${top - depth + 4} ${x(-rx * 0.5)},${top - depth} ${x(0)},${top - depth}` +
    ` C${x(rx * 0.5)},${top - depth} ${x(rx + 3)},${top - depth + 4} ${x(rx + 1.5)},${HEAD_Y + brow}` +
    ` C${x(rx - 1)},${HEAD_Y - ry * 0.45} ${x(rx * 0.4)},${HEAD_Y - ry * 0.62 + fringe} ${x(0)},${HEAD_Y - ry * 0.55 + fringe}` +
    ` C${x(-rx * 0.4)},${HEAD_Y - ry * 0.62 + fringe} ${x(-rx + 1)},${HEAD_Y - ry * 0.45} ${x(-rx - 1.5)},${HEAD_Y + brow} Z`
  // Волосы сзади до уровня bottom: прямые, ширина у низа — spread
  const fall = (bottom, spread, wave = 0) => {
    const pts = [
      [x(-rx - 3), HEAD_Y - ry * 0.2],
      [x(-rx - 3), top + 2],
      [x(0), top - 4],
      [x(rx + 3), top + 2],
      [x(rx + 3), HEAD_Y - ry * 0.2],
    ]
    const steps = 4
    for (let i = 1; i <= steps; i++) {
      const y = HEAD_Y + ((bottom - HEAD_Y) * i) / steps
      const w = rx + 3 + ((spread - rx - 3) * i) / steps + (wave && i < steps ? (i % 2 ? wave : -wave) : 0)
      pts.push([x(w), y])
    }
    pts.push([x(rx * 0.3), bottom + 2])
    pts.push([x(-rx * 0.3), bottom + 2])
    for (let i = steps; i >= 1; i--) {
      const y = HEAD_Y + ((bottom - HEAD_Y) * i) / steps
      const w = rx + 3 + ((spread - rx - 3) * i) / steps + (wave && i < steps ? (i % 2 ? -wave : wave) : 0)
      pts.push([x(-w), y])
    }
    return smooth(pts)
  }
  // Пряди по бокам лица до уровня bottom: лежат поверх плеч и одежды, между ними видны шея и грудь
  const strands = (bottom, width, wave = 0) => {
    const side = (k) => {
      const pts = [
        [x(k * (rx - 2)), HEAD_Y - ry * 0.3],
        [x(k * (rx + 4)), HEAD_Y],
        [x(k * (rx + 5 + wave)), HEAD_Y + (bottom - HEAD_Y) * 0.4],
        [x(k * (rx + 3 - wave)), HEAD_Y + (bottom - HEAD_Y) * 0.75],
        [x(k * (rx + 2)), bottom],
        [x(k * (rx + 2 - width)), bottom - 4],
        [x(k * (rx + 1 - width + wave)), HEAD_Y + (bottom - HEAD_Y) * 0.6],
        [x(k * (rx - 1)), HEAD_Y + ry * 0.4],
      ]
      return smooth(pts)
    }
    return `${side(1)} ${side(-1)}`
  }
  // Облако кудрей: бугорки по эллипсу вокруг головы
  const cloud = (r, bumps) => {
    let d = ''
    for (let i = 0; i < bumps; i++) {
      const a = Math.PI * (0.92 + (1.16 * i) / (bumps - 1))
      const cx = x(Math.cos(a) * (rx + 6)), cy = HEAD_Y - 2 + Math.sin(a) * (ry + 6)
      d += `M${cx + r},${cy} a${r},${r} 0 1,0 ${-2 * r},0 a${r},${r} 0 1,0 ${2 * r},0 `
    }
    return d
  }
  switch (hair) {
    case 'buzz':
      return { front: cap(1.5, -ry * 0.25) }
    case 'short':
      return { front: cap(5, -ry * 0.15, 3) }
    case 'pixie':
      return { front: cap(6, ry * 0.15, 8) }
    case 'bob':
      return { behind: fall(HEAD_Y + ry + 6, rx + 7), front: cap(5, ry * 0.4, 10) }
    case 'lob':
      return { behind: fall(SHOULDER_Y + 8, rx + 9), back: strands(SHOULDER_Y + 8, 9), front: cap(5, ry * 0.4, 4) }
    case 'long':
      return { behind: fall(SHOULDER_Y + 62, rx + 10), back: strands(SHOULDER_Y + 62, 11), front: cap(4, ry * 0.5, 2) }
    case 'wavy':
      return { behind: fall(SHOULDER_Y + 56, rx + 13, 3.5), back: strands(SHOULDER_Y + 56, 13, 3), front: cap(5, ry * 0.5, 3) }
    case 'curly':
      return { behind: cloud(10, 11) + fall(HEAD_Y + ry + 14, rx + 12, 2), front: cap(8, 0, 6) }
    case 'ponytail':
      return {
        behind: `M${x(rx * 0.5)},${top + 4} C${x(rx + 26)},${top + 6} ${x(rx + 24)},${HEAD_Y + 40} ${x(rx + 14)},${SHOULDER_Y + 30}` +
          ` C${x(rx + 8)},${HEAD_Y + 40} ${x(rx + 10)},${top + 22} ${x(rx * 0.2)},${top + 10} Z`,
        front: cap(3, -ry * 0.05),
      }
    case 'bun':
      return {
        behind: `M${x(11)},${top - 8} a11,10 0 1,0 -22,0 a11,10 0 1,0 22,0`,
        front: cap(3, -ry * 0.05),
      }
    case 'braid': {
      let d = ''
      for (let i = 0; i < 6; i++) {
        const cy = HEAD_Y + ry - 2 + i * 11, cx = x(rx * 0.55 + i * 1.6)
        d += `M${cx + 6},${cy} a6,6.5 0 1,0 -12,0 a6,6.5 0 1,0 12,0 `
      }
      return { braid: d, front: cap(4, ry * 0.3, 2) }
    }
    default:
      return {}
  }
}
