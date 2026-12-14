import CheckroomOutlined from '@mui/icons-material/CheckroomOutlined'

import EmptyPanel from '../../components/EmptyPanel.jsx'

// Макет 2.9 «Сегодня · пустой гардероб»: погода есть, собирать не из чего
export default function EmptyWardrobeCard({ onAdd }) {
  return (
    <EmptyPanel
      icon={<CheckroomOutlined />}
      tone="success"
      title="В гардеробе пока пусто"
      text="Добавь вещи — и мы соберём комплект под погоду."
      textVariant="body2"
      action="Добавить вещи"
      onAction={onAdd}
    />
  )
}
