import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { PLAYER_HEARTBEAT_MS, PLAYER_TIMEOUT_MS, QUALIFIER_ROUND_COUNT, ROUND_SECONDS } from '../game/constants.js'
import { createInitialState, PHASES, ROUND_PHASES, reducer } from '../game/reducer.js'
import { getQualifierRounds } from '../game/rounds.js'
import { createBots, planBotRound } from '../game/bots.js'
import { createLocalTransport } from './transport.js'

export function useHostRoom({ roomCode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () =>
    createInitialState({ roomCode, hostName: 'Host' }),
  )
  const stateRef = useRef(state)
  stateRef.current = state
  const transportRef = useRef(null)

  useEffect(() => {
    const transport = createLocalTransport({
      roomCode,
      onMessage: (msg) => {
        if (!msg || !msg.from || msg.from === 'host') return
        if (msg.kind === 'hello') {
          dispatch({ type: 'JOIN_PLAYER', id: msg.from, name: msg.payload?.name || 'Player', now: Date.now() })
        } else if (msg.kind === 'ping') {
          dispatch({ type: 'TOUCH_PLAYER', id: msg.from, now: Date.now() })
        } else if (msg.kind === 'click') {
          const { x, y } = msg.payload || {}
          dispatch({ type: 'SUBMIT_CLICK', playerId: msg.from, x, y, now: Date.now() })
        }
      },
    })
    transportRef.current = transport
    return () => {
      transport.close()
      transportRef.current = null
    }
  }, [roomCode])

  useEffect(() => {
    transportRef.current?.send({ kind: 'state', from: 'host', payload: { snapshot: state } })
  }, [state])

  useEffect(() => {
    if (state.phase !== PHASES.QUALIFIER) return undefined
    const timer = setInterval(() => {
      const now = Date.now()
      const s = stateRef.current
      const q = s.qualifier
      if (q.roundPhase === ROUND_PHASES.COUNTDOWN && now >= q.startedAt) {
        dispatch({ type: 'BEGIN_ROUND', now })
      } else if (q.roundPhase === ROUND_PHASES.ACTIVE) {
        const allDone =
          s.players.length > 0 && s.players.every((p) => q.finishes[p.id])
        if (now >= q.endsAt || allDone) dispatch({ type: 'END_ROUND', now })
      } else if (q.roundPhase === ROUND_PHASES.FEEDBACK && now >= q.endsAt) {
        dispatch({ type: 'NEXT_ROUND', now })
      }
    }, 200)
    return () => clearInterval(timer)
  }, [state.phase])

  useEffect(() => {
    if (state.phase !== PHASES.LOBBY) return undefined
    const timer = setInterval(() => {
      dispatch({ type: 'PRUNE_PLAYERS', now: Date.now(), timeoutMs: PLAYER_TIMEOUT_MS })
    }, 5000)
    return () => clearInterval(timer)
  }, [state.phase])

  const qualifierActive =
    state.phase === PHASES.QUALIFIER && state.qualifier.roundPhase === ROUND_PHASES.ACTIVE

  useEffect(() => {
    if (!qualifierActive) return undefined
    const round = getQualifierRounds(QUALIFIER_ROUND_COUNT)[state.qualifier.roundIndex]
    if (!round) return undefined
    const timers = []
    for (const p of stateRef.current.players) {
      if (!p.isBot) continue
      for (const ev of planBotRound(p, round, state.qualifier.startedAt, ROUND_SECONDS * 1000)) {
        const delay = Math.max(0, ev.at - Date.now())
        if (delay > ROUND_SECONDS * 1000) continue
        timers.push(
          setTimeout(() => {
            dispatch({ type: 'SUBMIT_CLICK', playerId: p.id, x: ev.point.x, y: ev.point.y, now: Date.now() })
          }, delay),
        )
      }
    }
    return () => timers.forEach(clearTimeout)
  }, [qualifierActive, state.qualifier.roundIndex, state.qualifier.startedAt])

  const addBots = useCallback((count = 3) => {
    for (const bot of createBots(count)) {
      dispatch({ type: 'JOIN_PLAYER', id: bot.id, name: bot.name, isBot: true, now: Date.now() })
    }
  }, [])

  const startQualifier = useCallback(() => dispatch({ type: 'START_QUALIFIER', now: Date.now() }), [])
  const proceedToBracket = useCallback(() => dispatch({ type: 'PROCEED_TO_BRACKET' }), [])
  const backToLobby = useCallback(() => dispatch({ type: 'BACK_TO_LOBBY' }), [])

  return { state, addBots, startQualifier, proceedToBracket, backToLobby }
}

export function usePlayerRoom({ roomCode, name }) {
  const [snapshot, setSnapshot] = useState(null)
  const [connected, setConnected] = useState(false)
  const [failed, setFailed] = useState(false)
  const myId = useMemo(() => `p_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`, [])
  const transportRef = useRef(null)

  useEffect(() => {
    const transport = createLocalTransport({
      roomCode,
      onMessage: (msg) => {
        if (!msg || msg.from !== 'host') return
        if (msg.kind === 'state' && msg.payload?.snapshot) {
          setConnected(true)
          setSnapshot(msg.payload.snapshot)
        }
      },
    })
    transportRef.current = transport
    transport.send({ kind: 'hello', from: myId, payload: { name } })
    const helloRetry = setInterval(
      () => transport.send({ kind: 'hello', from: myId, payload: { name } }),
      800,
    )
    const stopRetry = setTimeout(() => clearInterval(helloRetry), 3000)
    const failTimer = setTimeout(() => {
      setFailed((f) => (connectedRef.current ? f : true))
    }, 3500)
    const heartbeat = setInterval(() => {
      transport.send({ kind: 'ping', from: myId })
    }, PLAYER_HEARTBEAT_MS)
    return () => {
      clearInterval(helloRetry)
      clearInterval(heartbeat)
      clearTimeout(stopRetry)
      clearTimeout(failTimer)
      transport.close()
      transportRef.current = null
    }
  }, [roomCode, name, myId])

  const connectedRef = useRef(false)
  connectedRef.current = connected

  const sendClick = useCallback(
    (x, y) => {
      transportRef.current?.send({ kind: 'click', from: myId, payload: { x, y } })
    },
    [myId],
  )

  return { snapshot, connected, failed, sendClick, myId }
}

export function useNow(intervalMs = 100) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}
