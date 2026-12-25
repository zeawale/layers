import { showHalf } from './figureItems.js'
import useGarments from './garment.js'
import { accessoryPlace, garmentBox } from './shapes.js'

// Шапка и очки лежат поверх причёски, остальное — под прядями
const overHair = (item) => item.category === 'accessory' && ['head', 'eyes'].includes(accessoryPlace(item.name))

// Место каждой вещи на фигуре, снизу вверх: box — картинка в координатах viewBox до сдвига человеком (shapes.js),
// shape — силуэт вещи, half — что от неё видно: 'left', 'right' или 'whole' (figureItems.js), part — эта часть
// картинки по ширине, [от, до] в долях: половинка режется по середине вещи. top — поверх причёски,
// ready — силуэт уже измерен. figure — все поля фигуры
export default function usePlaced(figure, items) {
  const shapes = useGarments(items.map((item) => item.src))
  return items.map((item, index) => {
    const shape = shapes.get(item.src)
    const axis = shape?.axis ?? 0.5
    const half = showHalf(items, index)
    return {
      item,
      shape,
      ready: shape !== undefined,
      box: garmentBox(item.category, figure, item.name, shape),
      half,
      part: { left: [0, axis], right: [axis, 1], whole: [0, 1] }[half],
      top: overHair(item),
    }
  })
}
