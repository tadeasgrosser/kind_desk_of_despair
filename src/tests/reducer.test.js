import { describe, expect, it } from 'vitest'
import { createInitialState, PHASES, reducer, ROUND_PHASES } from '../game/reducer.js'
import { QUALIFIER_ROUND_COUNT } from '../game/constants.js'

const T0 = 1_000_000

function startedState() {
  let s = createInitialState({ roomCode: 'ABCDE', hostName: 'Host' })
  s = reducer(s, { type: 'JOIN_PLAYER', id: 'p1', name: 'Ana', now: T0 })
  s = reducer(s, { type: 'START_QUALIFIER', now: T0 })
  s = reducer(s, { type: 'BEGIN_ROUND', now: T0 + 10_000 })
  return s
}

describe('qualifier flow', () => {
  it('rejects clicks before the round starts', () => {
    let s = createInitialState({ roomCode: 'ABCDE', hostName: 'Host' })
    s = reducer(s, { type: 'JOIN_PLAYER', id: 'p1', name: 'Ana', now: T0 })
    s = reducer(s, { type: 'START_QUALIFIER', now: T0 })
    const before = s
    s = reducer(s, { type: 'SUBMIT_CLICK', playerId: 'p1', x: 0.35, y: 0.26, now: T0 + 100 })
    expect(s).toBe(before)
  })

  it('records a correct click and finishes the player', () => {
    const s = startedState()
    const after = reducer(s, { type: 'SUBMIT_CLICK', playerId: 'p1', x: 0.35, y: 0.26, now: T0 + 12_000 })
    expect(after.qualifier.finishes.p1.correct).toBe(true)
    expect(after.qualifier.finishes.p1.timeSec).toBeCloseTo(2.0)
  })

  it('locks the player after a miss, then accepts the next click', () => {
    const s = startedState()
    const miss = reducer(s, { type: 'SUBMIT_CLICK', playerId: 'p1', x: 0.9, y: 0.9, now: T0 + 12_000 })
    expect(miss.qualifier.locks.p1).toBe(T0 + 12_000 + 1500)
    const locked = reducer(miss, { type: 'SUBMIT_CLICK', playerId: 'p1', x: 0.9, y: 0.9, now: T0 + 12_500 })
    expect(locked).toBe(miss)
    const unlocked = reducer(miss, { type: 'SUBMIT_CLICK', playerId: 'p1', x: 0.9, y: 0.9, now: T0 + 14_000 })
    expect(unlocked.roundResults.p1[0].misclicks).toBe(2)
  })

  it('caps out a player who hits max misclicks', () => {
    const s = startedState()
    let cur = s
    for (let i = 0; i < 3; i += 1) {
      cur = reducer(cur, { type: 'SUBMIT_CLICK', playerId: 'p1', x: 0.9, y: 0.9, now: T0 + 11_000 + i * 2000 })
    }
    expect(cur.qualifier.finishes.p1.finished).toBe(true)
    expect(cur.qualifier.finishes.p1.reason).toBe('max-misclicks')
    expect(cur.qualifier.finishes.p1.timeSec).toBeGreaterThanOrEqual(15)
  })

  it('ends the round, reveals the bug, and moves to the leaderboard after 5 rounds', () => {
    let s = startedState()
    s = reducer(s, { type: 'SUBMIT_CLICK', playerId: 'p1', x: 0.35, y: 0.26, now: T0 + 12_000 })
    s = reducer(s, { type: 'END_ROUND', now: T0 + 20_000 })
    expect(s.qualifier.roundPhase).toBe(ROUND_PHASES.FEEDBACK)
    expect(s.qualifier.lastFeedback.bug.explanation).toBeTruthy()

    for (let r = 0; r < QUALIFIER_ROUND_COUNT; r += 1) {
      s = reducer(s, { type: 'BEGIN_ROUND', now: T0 + 30_000 + r * 1000 })
      s = reducer(s, { type: 'SUBMIT_CLICK', playerId: 'p1', x: 0.35, y: 0.26, now: T0 + 31_000 + r * 1000 })
      s = reducer(s, { type: 'END_ROUND', now: T0 + 40_000 + r * 1000 })
      s = reducer(s, { type: 'NEXT_ROUND', now: T0 + 50_000 + r * 1000 })
    }
    expect(s.phase).toBe(PHASES.LEADERBOARD)
    expect(s.totals).toHaveLength(1)
    expect(s.totals[0].seed).toBe(1)
    expect(s.totals[0].perRound).toHaveLength(QUALIFIER_ROUND_COUNT)
  })

  it('proceeds to the bracket phase', () => {
    let s = createInitialState({ roomCode: 'ABCDE', hostName: 'Host' })
    s = reducer(s, { type: 'PROCEED_TO_BRACKET' })
    expect(s.phase).toBe(PHASES.BRACKET)
  })
})
