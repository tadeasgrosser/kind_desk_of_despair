import { describe, expect, it } from 'vitest'
import { generateRoomCode, normalizeRoomCode } from '../game/roomCode.js'

describe('generateRoomCode', () => {
  it('makes 5-char codes from the safe alphabet', () => {
    for (let i = 0; i < 200; i += 1) {
      const code = generateRoomCode()
      expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{5}$/)
    }
  })
  it('uses the injected random source', () => {
    expect(generateRoomCode(5, () => 0)).toBe('AAAAA')
    expect(generateRoomCode(3, () => 0.999)).toBe('999')
  })
})

describe('normalizeRoomCode', () => {
  it('uppercases and strips invalid chars', () => {
    expect(normalizeRoomCode('ab0O1Iz')).toBe('ABZ')
    expect(normalizeRoomCode('abcde')).toBe('ABCDE')
    expect(normalizeRoomCode('a-b,c d!')).toBe('ABCD')
  })
})
