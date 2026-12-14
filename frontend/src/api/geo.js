import { api } from './client.js'

// Города — раздел «Города» в docs/API.md. Подсказки при вводе названия

export function searchCities(q) {
  return api(`/geo/cities?q=${encodeURIComponent(q)}`)
}

// Город по координатам для «Определить автоматически». 404 — в точке нет города, 502 — геокодер молчит
export function reverseCity(lat, lon) {
  return api(`/geo/reverse?lat=${lat}&lon=${lon}`)
}
