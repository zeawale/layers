// Фигура для конструктора и комплекта дня: силуэт-манекен и причёски (HANDBOOK 8, «Фигуру и причёски рисуем сами»).
// Всё в координатах viewBox 0 0 200 480: центр фигуры — x = 100. Значения полей — API.md, «Фигура»

export const VIEW_W = 200
export const VIEW_H = 480
export const CX = 100

// Пропорции. size — ширина (S/M/L), legs — длина ног; голова и торс одинаковые
const BODY = {
  female: { shoulder: 34, waist: 23, hip: 36, chest: 30, neck: 6.5, headRx: 17.5, headRy: 22 },
  male: { shoulder: 41, waist: 31, hip: 32, chest: 36, neck: 8, headRx: 19, headRy: 23 },
}
const SIZE = { s: 0.9, m: 1, l: 1.14 }
const LEGS = { short: 186, normal: 208, long: 230 }

export const HEAD_Y = 48
export const SHOULDER_Y = 92
const WAIST_Y = 172
const HIP_Y = 206

// Сглаженный путь через точки (Catmull-Rom → кривые Безье)
export function smooth(points, closed = true) {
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
    // Ноги расставлены — на столько стопа отставлена от середины: брюки на фото лежат штанинами врозь,
    // и между ними были видны обе ноги (HANDBOOK 8, «Ноги фигуры шире»)
    stance: b.hip * k * 0.37,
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
    [m.hip - 3 + m.stance * 0.12, HIP_Y + 40],
    [thigh + 10 + m.stance * 0.42, m.kneeY],
    [thigh + 3 + m.stance * 0.83, m.ankleY - 30],
    [thigh + m.stance, m.ankleY],
    [thigh + 4 + m.stance, m.footY - 3],
    [thigh + 3 + m.stance, m.footY],
    [5 + m.stance, m.footY],
    [5 + m.stance, m.ankleY - 2],
    [7 + m.stance * 0.42, m.kneeY],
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

// Аксессуар по названию вещи: в справочнике у аксессуаров нет подвида (attributes.md, category),
// а шапка, шарф и сумка лежат на фигуре в разных местах. Не узнали — у бедра, как сумка
const ACCESSORY_PLACES = [
  // Сумка первой: «сумочка» и «сумка на цепочке» — не очки и не колье
  ['side', /сумк|сумоч|рюкзак|шопер|шоппер|клатч/i],
  ['head', /шап[ко]|кепк|панам|берет|бейсболк|шляп|бини|ушанк|повязк/i],
  // С начала слова: «цепочка» — не очки
  ['eyes', /(^|[\s-])очк/i],
  ['neck', /шарф|платок|снуд|галстук|бус|колье|цеп|шейн/i],
  ['hands', /перчат|варежк|рукавиц|митенк/i],
  ['waist', /ремен|ремн|пояс/i],
]
export function accessoryPlace(name = '') {
  return ACCESSORY_PLACES.find(([, re]) => re.test(name))?.[0] ?? 'side'
}

// Насколько вещь шире тела, в точках viewBox: рукава и плечи вещи на вешалке шире плеч фигуры
const EASE = { top: 11, dress: 9, outerwear: 16, bottom: 9 }
// Боди заправляют в низ, а не носят поверх юбки
const TUCKED = /боди/i
// Сапоги высокие: им рамка от колена, а не от щиколотки. В справочнике у обуви нет подвида — узнаём по названию
const TALL_BOOTS = /сапо[гж]|ботфорт/i

// Где лежит картинка вещи на фигуре — { left, top, width, height } в координатах viewBox.
// shape — силуэт вещи (garment.js): верх, платье и куртка садятся по ширине плеч, низ — по талии, серединой
// по середине фигуры. Обувь и аксессуары — в свою рамку. Силуэта нет — все по рамке
export function garmentBox(category, figure, name, shape) {
  const slot = slotBox(category, figure, name)
  const ratio = shape?.ratio ?? slot.width / slot.height
  const m = measure(figure)
  const place = (width, y, at) => ({ width, height: width / ratio, left: CX - width * shape.axis, top: y - (width / ratio) * at })
  if (shape && ['top', 'dress', 'outerwear'].includes(category)) {
    let width = ((m.shoulder + EASE[category]) * 2) / shape.chest
    // Длинное не уходит под ноги, а вещь на странном фото не раздувается и не сжимается
    const longest = (m.footY - SHOULDER_Y) / (shape.bottom - shape.shoulder)
    width = Math.min(width, longest * ratio, VIEW_W * 1.15)
    return place(width, SHOULDER_Y - 1, shape.shoulder)
  }
  if (shape && category === 'bottom') {
    let width = ((m.waist + EASE.bottom) * 2) / shape.waist
    const longest = (m.footY - 2 - WAIST_Y) / (shape.bottom - shape.top)
    width = Math.min(width, longest * ratio, VIEW_W * 1.15)
    return place(width, WAIST_Y - 5, shape.top)
  }
  // Рамка: картинка вписана целиком и прижата, как сказано в align
  const width = Math.min(slot.width, slot.height * ratio)
  const height = width / ratio
  const top = slot.align.endsWith('bottom') ? slot.top + slot.height - height : slot.align === 'center' ? slot.top + (slot.height - height) / 2 : slot.top
  return { width, height, left: slot.left + (slot.width - width) / 2, top }
}

// Где лежит вещь: рамка в координатах viewBox и прижатие картинки в рамке (align — CSS object-position).
// Вещь вписывается в рамку целиком (contain): платье от плеч, брюки от талии, обувь стоит на полу.
// Рамки щедрые: у вещи на вешалке рукава разведены
function slotBox(category, figure, name) {
  const m = measure(figure)
  const box = (halfW, top, bottom, align = 'center top', cx = CX) => ({ left: cx - halfW, top, width: halfW * 2, height: bottom - top, align })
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
      if (TALL_BOOTS.test(name)) return box(m.hip + 14, m.kneeY - 4, m.footY + 5, 'center bottom')
      // Пара обуви на фото стоит вплотную, а стопы расставлены: рамка выше, чтобы пара доставала до обеих
      return box(m.hip + 4, m.ankleY - 30, m.footY + 5, 'center bottom')
    case 'accessory':
      switch (accessoryPlace(name)) {
        case 'head':
          // Рамка до верха фигуры: у шапки с помпоном и кепки спереди высота почти как ширина, в низкой они уже головы
          return box(m.headRx + 8, 0, HEAD_Y - m.headRy * 0.2, 'center bottom')
        case 'eyes':
          return box(m.headRx + 1, HEAD_Y - 9, HEAD_Y + 5, 'center')
        case 'neck':
          return box(m.shoulder - 4, HEAD_Y + m.headRy - 8, SHOULDER_Y + 46)
        case 'hands':
          return box(m.shoulder * 0.8 + 18, m.handY - 18, m.handY + 16, 'center')
        case 'waist':
          return box(m.waist + 10, WAIST_Y - 10, WAIST_Y + 12, 'center')
        default:
          return box(22, HIP_Y - 34, HIP_Y + 30, 'center', CX + m.hip + 16)
      }
    default:
      return box(m.shoulder + 18, SHOULDER_Y - 12, HIP_Y + 28)
  }
}

// Порядок слоёв по умолчанию, снизу вверх: обувь под брюками не видна, куртка поверх всего, боди под низом
const LAYER_ORDER = ['footwear', 'bottom', 'dress', 'top', 'outerwear', 'accessory']
export function layerRank({ category, name = '' }) {
  if (category === 'top' && TUCKED.test(name)) return LAYER_ORDER.indexOf('bottom') - 0.5
  return LAYER_ORDER.includes(category) ? LAYER_ORDER.indexOf(category) : LAYER_ORDER.length
}
