import { useEffect, useRef, useState } from 'react'

import { reverseCity, searchCities } from '../api/geo.js'

// Геолокация: ответ на запрос доступа ждём не дольше 10 с, позицию не старше 10 минут берём из кеша
const GEO_OPTIONS = { timeout: 10000, maximumAge: 600000 }

// Выбор города: подсказки GET /geo/cities при вводе и «Определить автоматически».
// Общий для онбординга (1.6) и профиля (4.3). initialQuery — что стоит в поле сразу
export default function useCitySearch(initialQuery = '') {
  const [query, setQuery] = useState(initialQuery)
  const [cities, setCities] = useState([])
  const [selected, setSelected] = useState(null)
  const [error, setError] = useState('')
  // Подсказок по запросу нет — «Город не найден» под полем (1.6.4)
  const [notFound, setNotFound] = useState(false)
  // «Определить автоматически»: idle → locating (1.6.1) → located (1.6.2) или failed (1.6.3), а если дело
  // в браузере — insecure (сайт открыт без https, геолокации нет вообще) или denied (человек не разрешил).
  // Город по координатам спрашиваем сразу (GET /geo/reverse): в поле название, а не «Моё местоположение»
  const [geo, setGeo] = useState('idle')
  const timer = useRef(null)
  // Номер последнего действия (ввод или геолокация). Ответы подсказок и геолокации приходят
  // не по порядку — чужой, устаревший ответ не должен затереть то, что человек сделал позже
  const seq = useRef(0)

  useEffect(() => () => {
    clearTimeout(timer.current)
    seq.current += 1
  }, [])

  function changeQuery(value) {
    const id = ++seq.current
    setQuery(value)
    setSelected(null)
    setError('')
    setNotFound(false)
    setGeo('idle')
    clearTimeout(timer.current)
    // Подсказки — с 3 символов: на 1–2 геокодер ищет только точные совпадения (API.md, GET /geo/cities)
    if (value.trim().length < 3) {
      setCities([])
      return
    }
    timer.current = setTimeout(() => {
      searchCities(value.trim())
        .then((data) => {
          if (id !== seq.current) return
          setCities(data.cities || [])
          setNotFound(!data.cities?.length)
        })
        // Геокодер не ответил (502) — говорим об этом, а не молча оставляем пустой список
        .catch((err) => {
          if (id !== seq.current) return
          setCities([])
          setError(err.message)
        })
    }, 300)
  }

  // После выбора подсказки скрываются, в поле остаётся выбранный город (HANDBOOK, раздел 8).
  // Правка поля снова показывает подсказки — через changeQuery
  function select(city) {
    // Выбрали город, пока шла геолокация или ждал поиск, — их поздний ответ не вернёт список и «Город не найден»
    seq.current += 1
    clearTimeout(timer.current)
    setGeo('idle')
    setCities([])
    setNotFound(false)
    setError('')
    setSelected(city)
    setQuery(city.name)
  }

  function geolocate() {
    const id = ++seq.current
    // Отложенный поиск по введённому не должен приехать после «Город определён»
    clearTimeout(timer.current)
    setCities([])
    setNotFound(false)
    setError('')
    // Без https браузеры геолокацию не дают и даже не спрашивают разрешения (кроме localhost)
    if (!window.isSecureContext || !navigator.geolocation) {
      setGeo('insecure')
      return
    }
    setGeo('locating')
    const failed = (reason = 'failed') => {
      if (id === seq.current) setGeo(reason)
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (id !== seq.current) return
        reverseCity(pos.coords.latitude, pos.coords.longitude)
          .then((city) => {
            if (id !== seq.current) return
            // Дальше как выбранная подсказка: в PATCH /users/me уйдут city, lat и lon вместе (API.md)
            setSelected(city)
            setQuery(city.name)
            setGeo('located')
          })
          // 404 — в точке нет города, 502 — геокодер молчит, нет сети: везде ручной ввод (1.6.3).
          // Истёкшая сессия — уже идёт переход на вход
          .catch((err) => !err.expired && failed())
      },
      (err) => failed(err.code === err.PERMISSION_DENIED ? 'denied' : 'failed'),
      GEO_OPTIONS,
    )
  }

  // Ошибка PATCH /users/me — показываем там же, где выбирали город (API.md, «Профиль»).
  // По названию 400 — «Город не найден» под полем (1.6.4). Выбранный город приходит с названием и координатами —
  // бэку искать его не нужно. Возвращает true, если ошибка про город и показана здесь; иначе экран показывает её сам
  function fail(err) {
    if (!selected && err.status === 400) {
      setNotFound(true)
      return true
    }
    return false
  }

  // Поля для PATCH /users/me: выбранный город — с координатами, иначе по названию (API.md, «Профиль»)
  let fields = null
  if (selected) {
    fields = { city: selected.name, lat: selected.lat, lon: selected.lon }
  } else if (query.trim()) {
    fields = { city: query.trim() }
  }

  return { query, cities, selected, error, notFound, geo, changeQuery, select, geolocate, fail, fields }
}
