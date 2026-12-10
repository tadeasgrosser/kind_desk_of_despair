import { COUNTDOWN_MS, FEEDBACK_MS, QUALIFIER_ROUND_COUNT, ROUND_SECONDS } from './constants.js'
import { evaluateClick, computeStandings, timeoutResult } from './scoring.js'
import { getQualifierRounds, zonesToRect } from './rounds.js'

export const PHASES = {
  MENU: 'menu',
  LOBBY: 'lobby',
  QUALIFIER: 'qualifier',
  LEADERBOARD: 'leaderboard',
  BRACKET: 'bracket',
}

export const ROUND_PHASES = {
  COUNTDOWN: 'countdown',
  ACTIVE: 'active',
  FEEDBACK: 'feedback',
}

export function createInitialState({ roomCode, hostName }) {
  return {
    v: 1,
    phase: PHASES.LOBBY,
    roomCode,
    hostName,
    players: [],
    roundResults: {},
    qualifier: {
      roundIndex: 0,
      roundPhase: null,
      startedAt: null,
      endsAt: null,
      finishes: {},
      lastFeedback: null,
    },
    totals: [],
  }
}

export function reducer(state, action) {
  switch (action.type) {
    case 'JOIN_PLAYER': {
      const { id, name, isBot } = action
      if (state.players.some((p) => p.id === id)) {
        return { ...state, players: state.players.map((p) => (p.id === id ? { ...p, name, lastSeen: action.now } : p)) }
      }
      return {
        ...state,
        players: [...state.players, { id, name, isBot: !!isBot, lastSeen: action.now }],
      }
    }
    case 'TOUCH_PLAYER': {
      if (!state.players.some((p) => p.id === action.id)) return state
      return { ...state, players: state.players.map((p) => (p.id === action.id ? { ...p, lastSeen: action.now } : p)) }
    }
    case 'REMOVE_PLAYER':
      return { ...state, players: state.players.filter((p) => p.id !== action.id) }
    case 'START_QUALIFIER': {
      return {
        ...state,
        phase: PHASES.QUALIFIER,
        roundResults: {},
        totals: [],
        qualifier: {
          roundIndex: 0,
          roundPhase: ROUND_PHASES.COUNTDOWN,
          startedAt: action.now + COUNTDOWN_MS,
          endsAt: action.now + COUNTDOWN_MS + ROUND_SECONDS * 1000,
          finishes: {},
          lastFeedback: null,
        },
      }
    }
    case 'BEGIN_ROUND': {
      return {
        ...state,
        qualifier: {
          ...state.qualifier,
          roundPhase: ROUND_PHASES.ACTIVE,
          startedAt: action.now,
          endsAt: action.now + ROUND_SECONDS * 1000,
          finishes: {},
          lastFeedback: null,
        },
      }
    }
    case 'SUBMIT_CLICK': {
      const { playerId, x, y, now } = action
      const q = state.qualifier
      if (state.phase !== PHASES.QUALIFIER || q.roundPhase !== ROUND_PHASES.ACTIVE) return state
      if (q.finishes[playerId]) return state
      const lock = (q.locks || {})[playerId]
      if (lock && now < lock) return state

      const rounds = getQualifierRounds(QUALIFIER_ROUND_COUNT)
      const round = rounds[q.roundIndex]
      if (!round) return state

      const prior = (state.roundResults[playerId] || {})[q.roundIndex] || {}
      const elapsedSec = (now - q.startedAt) / 1000
      const result = evaluateClick({
        x,
        y,
        zones: round.zones,
        elapsedSec,
        penaltySec: prior.penaltySec || 0,
        misclicks: prior.misclicks || 0,
        now,
      })

      let finishes = q.finishes
      let locks = q.locks || {}
      let roundResults = state.roundResults

      if (result.finished) {
        finishes = { ...finishes, [playerId]: result }
        roundResults = {
          ...roundResults,
          [playerId]: { ...(roundResults[playerId] || {}), [q.roundIndex]: result },
        }
        locks = { ...locks, [playerId]: 0 }
      } else {
        locks = { ...locks, [playerId]: result.lockedUntil }
        roundResults = {
          ...roundResults,
          [playerId]: { ...(roundResults[playerId] || {}), [q.roundIndex]: { ...result, timeSec: null } },
        }
      }

      return { ...state, roundResults, qualifier: { ...q, finishes, locks } }
    }
    case 'END_ROUND': {
      const q = state.qualifier
      const rounds = getQualifierRounds(QUALIFIER_ROUND_COUNT)
      const round = rounds[q.roundIndex]
      if (!round) return state
      const roundResults = { ...state.roundResults }
      for (const p of state.players) {
        const existing = (roundResults[p.id] || {})[q.roundIndex]
        if (!existing || !existing.finished) {
          const prior = existing || {}
          const res = timeoutResult(prior.penaltySec || 0, prior.misclicks || 0)
          roundResults[p.id] = { ...(roundResults[p.id] || {}), [q.roundIndex]: res }
        }
      }
      const bug = { zones: round.zones, rect: zonesToRect(round.zones), explanation: round.explanation, fix: round.fix, label: round.zones[0]?.label }
      const standings = computeStandings(state.players, roundResults, q.roundIndex + 1)
      return {
        ...state,
        qualifier: {
          ...q,
          roundPhase: ROUND_PHASES.FEEDBACK,
          endsAt: action.now + FEEDBACK_MS,
          roundResults,
          lastFeedback: { roundIndex: q.roundIndex, bug, standings },
        },
      }
    }
    case 'NEXT_ROUND': {
      const q = state.qualifier
      const nextIndex = q.roundIndex + 1
      if (nextIndex >= QUALIFIER_ROUND_COUNT) {
        const standings = computeStandings(state.players, state.roundResults, QUALIFIER_ROUND_COUNT)
        return {
          ...state,
          phase: PHASES.LEADERBOARD,
          totals: standings,
          qualifier: { ...q, roundPhase: null, startedAt: null, endsAt: null, locks: {} },
        }
      }
      return {
        ...state,
        qualifier: {
          ...q,
          roundIndex: nextIndex,
          roundPhase: ROUND_PHASES.COUNTDOWN,
          startedAt: action.now + COUNTDOWN_MS,
          endsAt: action.now + COUNTDOWN_MS + ROUND_SECONDS * 1000,
          finishes: {},
          locks: {},
          lastFeedback: null,
        },
      }
    }
    case 'PROCEED_TO_BRACKET':
      return { ...state, phase: PHASES.BRACKET }
    case 'BACK_TO_LOBBY':
      return { ...createInitialState({ roomCode: state.roomCode, hostName: state.hostName }) }
    case 'PRUNE_PLAYERS': {
      const alive = state.players.filter((p) => p.isBot || action.now - (p.lastSeen || 0) < action.timeoutMs)
      if (alive.length === state.players.length) return state
      return { ...state, players: alive }
    }
    default:
      return state
  }
}
