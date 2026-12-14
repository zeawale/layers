import { useEffect, useState } from 'react'

import { getMyStats } from '../../api/users.js'

// Счётчики под шапкой профиля считает бэк (GET /users/me/stats, HANDBOOK 8): раньше ради трёх чисел
// грузили весь гардероб и всю историю. Зависим от id, а не от объекта user: смена фото кладёт новый user
export default function useProfileStats(user) {
  const userId = user?.id
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!userId) return
    let alive = true
    setStats(null)
    setError(null)
    getMyStats()
      .then((data) => alive && setStats(data))
      // Истёкшая сессия — уже идёт переход на вход, ошибку не показываем
      .catch((err) => alive && !err.expired && setError(err))
    return () => { alive = false }
  }, [userId, attempt])

  return { stats, error, retry: () => setAttempt((n) => n + 1) }
}
