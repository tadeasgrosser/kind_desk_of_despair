const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateRoomCode(length = 5, random = Math.random) {
  let code = ''
  for (let i = 0; i < length; i += 1) {
    code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)]
  }
  return code
}

export function normalizeRoomCode(raw) {
  return String(raw || '')
    .toUpperCase()
    .split('')
    .filter((ch) => CODE_ALPHABET.includes(ch))
    .slice(0, 5)
    .join('')
}

export function makePlayerId() {
  return `p_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`
}
