import { useEffect, useRef, useState } from 'react'

import { mediaUrl } from '../../api/client.js'
import { recognizeItem } from '../../api/items.js'
import { uploadPhoto } from '../../api/photos.js'

// Фото новой вещи: загрузка и распознавание. stage: photo → upload → recognize → form, а если на фото не вещь —
// not_clothing: просим другое фото, сохранить всё равно можно (HANDBOOK 8).
// onFields({ category, color }) — чем предзаполнить форму, пусто — заполнит человек.
// auto — какие поля заполнило распознавание
export default function useNewItemPhoto(onFields) {
  const [stage, setStage] = useState('photo')
  const [preview, setPreview] = useState(null)
  const [photo, setPhoto] = useState(null)
  const [error, setError] = useState('')
  const [auto, setAuto] = useState({})

  // Локальный адрес (blob:) освобождаем, когда он больше не нужен; адрес фото с бэка освобождать не надо
  useEffect(() => () => preview?.startsWith('blob:') && URL.revokeObjectURL(preview), [preview])
  // Номер попытки: экран закрыли, взяли другое фото или решили заполнить руками — поздний ответ уже не нужен
  const run = useRef(0)
  useEffect(() => () => { run.current += 1 }, [])

  function toForm(fields = {}) {
    run.current += 1
    onFields(fields)
    setAuto({ category: Boolean(fields.category), color: Boolean(fields.color) })
    setStage('form')
  }

  async function take(file) {
    const id = ++run.current
    setError('')
    setPreview(URL.createObjectURL(file))
    setStage('upload')
    let uploaded
    try {
      uploaded = await uploadPhoto(file)
    } catch (err) {
      if (id !== run.current) return
      // 413 и 415 — текст из api/photos.js: «Фото больше 10 МБ — выбери поменьше», «Подойдёт фото в JPEG, PNG, WebP или HEIC»
      setError(err.message)
      setPreview(null)
      setStage('photo')
      return
    }
    if (id !== run.current) return
    setPhoto(uploaded)
    // Дальше показываем JPEG с бэка: HEIC с iPhone, кроме Safari, браузеры сами не рисуют
    setPreview(mediaUrl(uploaded.url))
    setStage('recognize')
    try {
      const r = await recognizeItem(uploaded.id)
      if (id !== run.current) return
      if (r.clothing === false) setStage('not_clothing')
      else toForm({ category: r.category.value, color: r.color.value })
    } catch {
      // Не распознали или не дождались — не беда: фото есть, поля заполнит человек
      if (id === run.current) toForm()
    }
  }

  function clear() {
    run.current += 1
    setPhoto(null)
    setPreview(null)
    setError('')
    setAuto({})
  }

  return {
    stage, preview, photo, error, auto, take,
    // Без фото; с фото, но руками; другое фото
    manual: () => { clear(); toForm() },
    skip: () => toForm(),
    retake: () => { clear(); setStage('photo') },
  }
}
