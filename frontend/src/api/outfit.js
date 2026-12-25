import { api } from './client.js'

// Рекомендации, оценки и история — разделы «Рекомендации» и «Оценки и история» в docs/API.md

// Комплект на сегодня — объект OutfitDay
export function getToday() {
  return api('/outfit/today')
}

// from, to — даты YYYY-MM-DD; без них бэк отдаёт последние 30 дней
// rating — только комплекты с этой оценкой: экран «Нравится» из профиля (API.md, GET /outfit/history)
export function getHistory({ from, to, rating } = {}) {
  const params = new URLSearchParams()
  if (from) params.set('from', from)
  if (to) params.set('to', to)
  if (rating) params.set('rating', rating)
  const query = params.toString()
  return api(`/outfit/history${query ? `?${query}` : ''}`)
}

// «Другой вариант»: новый вариант в конец, он же выбранный. 409 — другого нет или комплект надет, 429 — лимит
export function regenerate() {
  return api('/outfit/today/regenerate', { method: 'POST' })
}

// Вернуться к прошлому варианту: какой вариант на экране, тот и выбран
export function selectVariant(id) {
  return api(`/outfit/${id}/select`, { method: 'POST' })
}

// Оценка и «надет»: { rating: 'like' | 'dislike' | null } и/или { worn: true | false }. Ответ — один Outfit
export function sendFeedback(id, changes) {
  return api(`/outfit/${id}/feedback`, { method: 'POST', body: JSON.stringify(changes) })
}

// «Надеть сегодня» в конструкторе: свой комплект становится выбранным вариантом дня (custom: true).
// itemIds — в порядке слоёв, снизу вверх, shifts и figure — как у «Моих комплектов»: на главном вещи лежат
// как в конструкторе, и фигура та же.
// Лимит вариантов не тратит; тот же набор второй раз не копируется. Ответ — OutfitDay
export function wearCustom({ itemIds, shifts = [], figure }) {
  return api('/outfit/today/custom', { method: 'POST', body: JSON.stringify({ item_ids: itemIds, shifts, figure }) })
}
