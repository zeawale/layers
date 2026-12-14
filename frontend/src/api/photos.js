import { api, mediaUrl } from './client.js'

// Фото — раздел «Фото» в docs/API.md. Один и тот же файл годится и для вещи, и для профиля

// Форматы, которые принимает POST /photos, — для accept у выбора файла. HEIC и HEIF — фото из галереи iPhone
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif'

const UPLOAD_ERRORS = {
  413: 'Фото больше 10 МБ — выбери поменьше',
  415: 'Подойдёт фото в JPEG, PNG, WebP или HEIC',
}

export async function uploadPhoto(file) {
  const body = new FormData()
  body.append('file', file)
  try {
    return await api('/photos', { method: 'POST', body })
  } catch (err) {
    if (UPLOAD_ERRORS[err.status]) err.message = UPLOAD_ERRORS[err.status]
    throw err
  }
}

// Вещь без фона, подчищенная ластиком (API.md, PUT /photos/{id}/cutout): PNG с холста
export async function saveCutout(photoId, blob) {
  const body = new FormData()
  body.append('file', blob, 'cutout.png')
  try {
    return await api(`/photos/${photoId}/cutout`, { method: 'PUT', body })
  } catch (err) {
    if (err.status === 413) err.message = 'Картинка больше 10 МБ — сотри фон на фото поменьше'
    throw err
  }
}

// Адрес фото вещи для показа: вещь без фона, пока её нет — обычное фото (API.md, Photo)
export function itemPhotoUrl(photo) {
  return mediaUrl(photo?.cutout_url ?? photo?.url)
}

// Пиксели картинки по адресу из itemPhotoUrl — для холста: ластик фона и попадание пальцем в вещь.
// Свой запрос мимо кэша: картинка, показанная обычным <img>, закэширована без заголовков CORS,
// и холст с ней «испорчен» — пиксели не прочитать
export async function loadPhotoPixels(url) {
  const response = await fetch(url, { mode: 'cors', cache: 'reload' })
  if (!response.ok) throw new Error('Фото не загрузилось')
  const bitmap = await createImageBitmap(await response.blob())
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bitmap, 0, 0)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}
