import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Box, Button } from '@mui/material'
import CheckroomOutlined from '@mui/icons-material/CheckroomOutlined'

import { getToken } from '../api/client.js'
import { deleteLook, listLooks } from '../api/looks.js'
import { getMe } from '../api/users.js'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import EmptyPanel from '../components/EmptyPanel.jsx'
import { LoadError, Loading } from '../components/LoadState.jsx'
import ScreenHeader from '../components/ScreenHeader.jsx'
import useGoBack from '../hooks/useGoBack.js'
import LookCard from './looks/LookCard.jsx'

// «Мои комплекты» (API.md): собранные в конструкторе, сначала последние изменённые.
// Нажатие открывает комплект в конструкторе, корзина — удалить с подтверждением
export default function Looks() {
  const navigate = useNavigate()
  const goBack = useGoBack('/wardrobe')
  const [looks, setLooks] = useState(null)
  const [figure, setFigure] = useState(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [removing, setRemoving] = useState(null) // комплект, который спрашиваем удалить
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    let active = true
    setError('')
    Promise.all([listLooks(), getMe()])
      .then(([data, me]) => {
        if (!active) return
        setLooks(data.looks)
        setFigure(me.figure)
      })
      .catch((err) => active && setError(err.message))
    return () => { active = false }
  }, [attempt])

  const create = () => navigate('/constructor')

  async function confirmDelete() {
    setDeleting(true)
    setDeleteError('')
    try {
      await deleteLook(removing.id)
      setLooks((list) => list.filter((l) => l.id !== removing.id))
      setRemoving(null)
    } catch (err) {
      // 404 — уже удалили в другой вкладке: убираем и из списка
      if (err.status === 404) {
        setLooks((list) => list.filter((l) => l.id !== removing.id))
        setRemoving(null)
      } else setDeleteError(err.message)
    } finally {
      setDeleting(false)
    }
  }

  if (!getToken()) return <Navigate to="/login" replace />

  return (
    <Box sx={{ px: 3, pt: 2.5, pb: 3 }}>
      <ScreenHeader title="Мои комплекты" onBack={goBack} />
      {error && <LoadError message={error} onRetry={() => setAttempt((n) => n + 1)} />}
      {!error && !looks && <Loading />}
      {looks?.length === 0 && (
        <EmptyPanel
          icon={<CheckroomOutlined />}
          title="Пока ни одного комплекта"
          text="Собери комплект на фигуре в конструкторе и сохрани — он появится здесь."
          action="Собрать комплект"
          onAction={create}
        />
      )}
      {looks?.length > 0 && (
        <>
          <Button variant="contained" fullWidth onClick={create} sx={{ mb: 2 }}>Собрать новый</Button>
          <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 1.5 }}>
            {looks.map((look) => (
              <LookCard
                key={look.id}
                look={look}
                figure={figure}
                onOpen={() => navigate(`/constructor?look=${look.id}`)}
                onDelete={() => { setDeleteError(''); setRemoving(look) }}
              />
            ))}
          </Box>
        </>
      )}
      <ConfirmDialog
        open={Boolean(removing)}
        title="Удалить комплект?"
        text="Вещи останутся в гардеробе, пропадёт только этот комплект."
        loading={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onClose={() => setRemoving(null)}
      />
    </Box>
  )
}
