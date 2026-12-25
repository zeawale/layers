import { useState } from 'react'

import { layerRank } from '../../components/figure/shapes.js'

// Платье заменяет верх с низом, верх или низ — платье
const CONFLICTS = { dress: ['top', 'bottom'], top: ['dress'], bottom: ['dress'] }
const MANY = ['accessory']
const pickRandom = (list) => list[Math.floor(Math.random() * list.length)]

// Слои конструктора: вещи снизу вверх. Новая вещь встаёт в свой слой по умолчанию (обувь под брюками,
// куртка поверх). Вещь, которую двигают, встаёт поверх остальных; порядок можно поменять и в «Слоях»
export default function useOutfitLayers(initial = []) {
  const [layers, setLayers] = useState(initial)

  function toggle(item) {
    setLayers((current) => {
      if (current.some((i) => i.id === item.id)) return current.filter((i) => i.id !== item.id)
      // Аксессуаров может быть несколько (шапка, шарф, сумка), остальное — по одной вещи на категорию
      const replaced = [...(MANY.includes(item.category) ? [] : [item.category]), ...(CONFLICTS[item.category] ?? [])]
      const kept = current.filter((i) => !replaced.includes(i.category))
      const at = kept.findIndex((i) => layerRank(i) > layerRank(item))
      return at === -1 ? [...kept, item] : [...kept.slice(0, at), item, ...kept.slice(at)]
    })
  }

  function move(index, delta) {
    setLayers((current) => {
      const to = index + delta
      if (to < 0 || to >= current.length) return current
      const next = [...current]
      ;[next[index], next[to]] = [next[to], next[index]]
      return next
    })
  }

  const remove = (id) => setLayers((current) => current.filter((item) => item.id !== id))

  // Вещь двигают, растягивают или крутят — она ложится поверх остальных: так её заправляют или выпускают (HANDBOOK 8)
  const raise = (id) => setLayers((current) => {
    const item = current.find((i) => i.id === id)
    return !item || current[current.length - 1] === item ? current : [...current.filter((i) => i !== item), item]
  })

  // «Случайный комплект»: платье или верх с низом, иногда верхняя одежда, обувь и аксессуар — если они есть
  function shuffle(wardrobe) {
    const of = (category) => wardrobe.filter((item) => item.category === category)
    const useDress = of('dress').length > 0 && (!of('top').length || !of('bottom').length || Math.random() < 0.3)
    const categories = useDress ? ['dress'] : ['top', 'bottom']
    if (Math.random() < 0.5) categories.push('outerwear')
    categories.push('footwear')
    if (Math.random() < 0.3) categories.push('accessory')
    const picked = categories.map((c) => of(c)).filter((list) => list.length).map(pickRandom)
    setLayers(picked.sort((a, b) => layerRank(a) - layerRank(b)))
  }

  return { layers, setLayers, toggle, move, remove, raise, shuffle }
}
