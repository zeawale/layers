import { api } from './client.js'

// Мои комплекты — раздел «Мои комплекты» в docs/API.md. Вещи — в порядке слоёв, снизу вверх

export function listLooks() {
  return api('/looks')
}

export function getLook(id) {
  // Адрес вида /looks/abc — такого комплекта нет. Бэк ответил бы 422 по-английски, экран умеет 404
  if (!/^\d+$/.test(String(id))) {
    const error = new Error('Такого комплекта нет')
    error.status = 404
    return Promise.reject(error)
  }
  return api(`/looks/${id}`)
}

// shifts — [{ item_id, dx, dy }]: вещи, сдвинутые пальцем; figure — образ фигуры комплекта (API.md, Look)
export function createLook({ name, itemIds, shifts = [], figure }) {
  return api('/looks', { method: 'POST', body: JSON.stringify({ name, item_ids: itemIds, shifts, figure }) })
}

// Передаём только то, что меняем: itemIds заменяет список целиком, name: null убирает название.
// Сдвиги бэк принимает только вместе со списком вещей
export function updateLook(id, { name, itemIds, shifts = [], figure }) {
  const body = {}
  if (name !== undefined) body.name = name
  if (figure !== undefined) body.figure = figure
  if (itemIds !== undefined) Object.assign(body, { item_ids: itemIds, shifts })
  return api(`/looks/${id}`, { method: 'PATCH', body: JSON.stringify(body) })
}

export function deleteLook(id) {
  return api(`/looks/${id}`, { method: 'DELETE' })
}
