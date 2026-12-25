// Кнопка половинки (HANDBOOK 8) ходит по кругу с того, что сейчас видно на фигуре:
// целиком → левая половина → правая половина → целиком. half — 'left', 'right' или 'whole' (showHalf)
const NEXT = { whole: 'left', left: 'right', right: 'whole' }
const LABEL = { left: 'Показать левую половину', right: 'Показать правую половину', whole: 'Показать целиком' }

export const nextHalf = (half) => NEXT[half]

// Подпись кнопки — что будет после нажатия
export const nextHalfLabel = (half) => LABEL[NEXT[half]]
