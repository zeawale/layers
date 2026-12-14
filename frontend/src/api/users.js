import { api } from './client.js'

// Профиль — раздел «Профиль» в docs/API.md

export function getMe() {
  return api('/users/me')
}

// Передаём только то, что меняем. preferences заменяется целиком
export function updateMe(changes) {
  return api('/users/me', { method: 'PATCH', body: JSON.stringify(changes) })
}

// Счётчики под шапкой профиля (4.2): вещи, дни с комплектом и сколько из них с «Нравится»
export function getMyStats() {
  return api('/users/me/stats')
}
