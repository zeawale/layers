import { api } from './client.js'

// Гардероб — раздел «Гардероб» в docs/API.md

export function listItems() {
  return api('/items')
}

export function createItem(item) {
  return api('/items', { method: 'POST', body: JSON.stringify(item) })
}

// Только предзаполняет форму, вещь не сохраняет (раздел «Распознавание фото»).
// Ниже порога бэк присылает value: null — такое поле не предзаполняем.
// Первое распознавание после старта бэка — до минуты; дольше полутора не ждём, форму заполнит человек
export function recognizeItem(photoId) {
  return api('/items/recognize', { method: 'POST', body: JSON.stringify({ photo_id: photoId }), signal: AbortSignal.timeout(90000) })
}

export function getItem(id) {
  // Адрес вида /wardrobe/abc — такой вещи нет. Бэк ответил бы 422 по-английски, экраны же умеют 404
  if (!/^\d+$/.test(String(id))) {
    const error = new Error('Такой вещи нет')
    error.status = 404
    return Promise.reject(error)
  }
  return api(`/items/${id}`)
}

// Передаём только то, что меняем; photo_id: null отвязывает фото
export function updateItem(id, changes) {
  return api(`/items/${id}`, { method: 'PATCH', body: JSON.stringify(changes) })
}

// Вещь удаляется вместе с фото; из прошлых комплектов она пропадает, сами дни остаются
export function deleteItem(id) {
  return api(`/items/${id}`, { method: 'DELETE' })
}

// Всё или ничего: одна чужая или несуществующая — не удаляется ни одна. Не больше 100 за раз
export function bulkDeleteItems(ids) {
  return api('/items/bulk-delete', { method: 'POST', body: JSON.stringify({ ids }) })
}
