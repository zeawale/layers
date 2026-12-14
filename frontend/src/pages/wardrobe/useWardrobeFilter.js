import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'

// Поиск без учёта регистра и «ё»: «черн» находит «Чёрные джинсы»
const normalize = (s) => s.toLowerCase().replaceAll('ё', 'е')

// Поиск по названию и табы категорий (HANDBOOK 8) — у себя: список вещей загружен целиком (API.md, GET /items).
// categories — справочник category. tabs — «Все» и категории, где есть вещи, с числом вещей;
// shown — вещи после таба и поиска; clear() — сбросить оба. Таб — в адресе (?category=…):
// вернулись из карточки вещи — тот же таб
export default function useWardrobeFilter(items, categories) {
  const [query, setQuery] = useState('')
  const [params, setParams] = useSearchParams()
  const picked = params.get('category') // null — «Все»
  const setPicked = (value) => setParams(value ? { category: value } : {}, { replace: true })
  const list = items ?? []
  const count = (value) => list.filter((item) => item.category === value).length
  const tabs = [
    { value: null, label: `Все ${list.length}` },
    ...(categories ?? []).filter((c) => count(c.value) > 0).map((c) => ({ value: c.value, label: `${c.label} ${count(c.value)}` })),
  ]
  // Удалили последнюю вещь категории — её таба больше нет, показываем «Все»
  const category = tabs.some((t) => t.value === picked) ? picked : null
  const q = normalize(query.trim())
  const shown = list.filter((item) => (!category || item.category === category) && normalize(item.name).includes(q))
  return {
    query, setQuery, category, setCategory: setPicked, tabs, shown,
    clear: () => { setQuery(''); setPicked(null) },
  }
}
