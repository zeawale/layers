const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
const TOKEN_KEY = 'layers_token'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

// Фото бэк отдаёт относительным адресом (/media/...), базовый адрес знает только api/
export function mediaUrl(path) {
  return path ? `${BASE_URL}${path}` : null
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

// as: 'blob' — ответ не JSON, а файл
export async function api(path, { as, ...options } = {}) {
  const token = getToken()
  const headers = { ...options.headers }
  // Фото уходят как FormData: Content-Type с границей частей браузер ставит сам
  if (!(options.body instanceof FormData)) headers['Content-Type'] ??= 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`${BASE_URL}${path}`, { ...options, headers })
  } catch {
    // fetch падает до ответа, когда нет сети или бэк не запущен — текст браузера «Failed to fetch» не показываем.
    // offline — экран может показать своё состояние «Нет соединения» (макет 2.11)
    const error = new Error('Нет связи с сервером. Проверь интернет и попробуй ещё раз')
    error.offline = true
    throw error
  }

  // 401 на входе — неверный пароль, а не истёкшая сессия: его показываем на форме
  if (response.status === 401 && token && path !== '/auth/login') {
    setToken(null)
    // Экран входа по ?expired показывает «Сессия истекла — войди заново» (макет 2.12)
    window.location.href = '/login?expired=1'
    // expired — редирект уже идёт: экраны эту ошибку не показывают
    const error = new Error('Сессия истекла')
    error.expired = true
    throw error
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    // У 422 detail — список ошибок по полям, у остальных — строка
    const detail = Array.isArray(body.detail) ? body.detail.map((e) => e.msg).join('. ') : body.detail
    const error = new Error(detail ?? `HTTP ${response.status}`)
    error.status = response.status
    // 422: какое поле не прошло — { email: '…', password: '…' }. Экран показывает под полем свой текст по-русски
    if (Array.isArray(body.detail)) {
      error.fields = Object.fromEntries(body.detail.map((e) => [e.loc?.[e.loc.length - 1], e.msg]))
    }
    throw error
  }

  if (response.status === 204) return null
  return as === 'blob' ? response.blob() : response.json()
}
