import { api, mediaUrl } from './client.js'

// Фото — раздел «Фото» в docs/API.md. Один и тот же файл годится и для вещи, и для профиля

// Форматы, которые принимает POST /photos, — для accept у выбора файла. HEIC и HEIF — фото из галереи iPhone
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp,image/heic,image/heif'

const UPLOAD_ERRORS = {
  413: 'Фото больше 10 МБ — выбери поменьше',
  415: 'Подойдёт фото в JPEG, PNG, WebP или HEIC',
}

// Телефон снимает по 5–15 МБ, а бэк всё равно хранит 1024 px: уменьшаем ещё на телефоне. Так быстрее,
// лимит 10 МБ не мешает, а Live Photo, портрет и HEIC уезжают обычным JPEG. Браузер не умеет открыть
// формат (HEIC не в Safari) — отправляем как есть, бэк разберётся
const UPLOAD_SIDE = 2048
async function toUpload(file) {
  try {
    const canvas = await drawn(file, UPLOAD_SIDE, 'white')
    const jpeg = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.9) })
    return jpeg ?? file
  } catch {
    return file
  }
}

export async function uploadPhoto(file) {
  const body = new FormData()
  const photo = await toUpload(file)
  body.append('file', photo, photo === file ? file.name : 'photo.jpg')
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

// Вырезать вещь заново по исходному фото (API.md, POST /photos/{id}/cutout/auto). Возвращает пиксели,
// на бэке ничего не меняется, пока человек не сохранит
export async function autoCutout(photoId) {
  return blobPixels(await api(`/photos/${photoId}/cutout/auto`, { method: 'POST', as: 'blob' }))
}

// Адрес фото вещи для показа: вещь без фона, пока её нет — обычное фото (API.md, Photo)
export function itemPhotoUrl(photo) {
  return mediaUrl(photo?.cutout_url ?? photo?.url)
}

// Пиксели картинки по адресу из itemPhotoUrl — для холста: ластик фона и силуэт вещи на фигуре.
// maxSide — уменьшить по длинной стороне. Когда бэк на другом адресе (разработка), запрос мимо кэша:
// картинка, показанная обычным <img>, закэширована без заголовков CORS, и пиксели с неё не прочитать
export async function loadPhotoPixels(url, maxSide) {
  const foreign = new URL(url, window.location.href).origin !== window.location.origin
  const response = await fetch(url, { mode: 'cors', cache: foreign ? 'reload' : 'default' })
  if (!response.ok) throw new Error('Фото не загрузилось')
  return blobPixels(await response.blob(), maxSide)
}

async function blobPixels(blob, maxSide = Infinity) {
  const canvas = await drawn(blob, maxSide)
  return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
}

// Картинка на холсте, не больше maxSide по длинной стороне. background — цвет под прозрачными местами
async function drawn(blob, maxSide, background) {
  const bitmap = await createImageBitmap(blob)
  const k = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * k))
  canvas.height = Math.max(1, Math.round(bitmap.height * k))
  const ctx = canvas.getContext('2d')
  if (background) {
    ctx.fillStyle = background
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas
}
