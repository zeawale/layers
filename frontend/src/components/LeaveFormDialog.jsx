import ConfirmDialog from './ConfirmDialog.jsx'

// Крестик в форме вещи, когда в ней что-то изменено (HANDBOOK 8, «Выход из формы вещи»):
// заполненные поля и загруженное фото не пропадают от случайного нажатия
export default function LeaveFormDialog({ open, onLeave, onStay }) {
  return (
    <ConfirmDialog
      open={open}
      title="Выйти без сохранения?"
      text="Изменения в вещи не сохранятся."
      confirmLabel="Выйти"
      cancelLabel="Остаться"
      onConfirm={onLeave}
      onClose={onStay}
    />
  )
}
