import { showHalf } from './figureItems.js'
import useGarments from './garment.js'
import { accessoryPlace, garmentBox } from './shapes.js'

// Шапка и очки лежат поверх причёски, остальное — под прядями
const overHair = (item) => item.category === 'accessory' && ['head', 'eyes'].includes(accessoryPlace(item.name))

// Место каждой вещи на фигуре, снизу вверх: box — картинка в координатах viewBox до сдвига человеком (shapes.js),
// shape — силуэт вещи, axis — её середина (по ней режется половинка), half — половинкой, top — поверх причёски,
// ready — силуэт уже измерен. figure — все поля фигуры
export default function usePlaced(figure, items) {
  const shapes = useGarments(items.map((item) => item.src))
  return items.map((item, index) => {
    const shape = shapes.get(item.src)
    return {
      item,
      shape,
      ready: shape !== undefined,
      box: garmentBox(item.category, figure, item.name, shape),
      axis: shape?.axis ?? 0.5,
      half: showHalf(items, index),
      top: overHair(item),
    }
  })
}
