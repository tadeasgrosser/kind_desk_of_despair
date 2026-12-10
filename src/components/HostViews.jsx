import { useMemo, useRef, useState } from 'react'
import { QUALIFIER_ROUND_COUNT, ROUND_SECONDS } from '../game/constants.js'
import { getQualifierRounds } from '../game/rounds.js'
import { formatSeconds } from '../game/scoring.js'
import { useNow } from '../net/useGameRoom.js'
import BugHuntImage from './BugHuntImage.jsx'
import LeaderboardTable from './Leaderboard.jsx'

export function HostLobby({ state, roomCode, onAddBots, onStart, onQuickSolo, onLeave }) {
  const [showHelper, setShowHelper] = useState(false)
  const humans = state.players.filter((p) => !p.isBot)
  const bots = state.players.filter((p) => p.isBot)
  const [copied, setCopied] = useState(false)

  function copyCode() {
    navigator.clipboard?.writeText(roomCode).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    })
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">Host Lobby</h1>
        <button onClick={onLeave} className="text-sm text-zinc-400 hover:text-zinc-200">
          ✕ close room
        </button>
      </div>

      <div className="rounded-2xl bg-zinc-900/70 ring-1 ring-lime-400/30 p-6 text-center">
        <p className="text-xs uppercase tracking-widest text-zinc-400">Room code — share with players</p>
        <div className="my-3 flex justify-center gap-2">
          {roomCode.split('').map((ch, i) => (
            <span
              key={i}
              className="w-12 h-14 flex items-center justify-center rounded-lg bg-zinc-800 ring-1 ring-lime-400/40 text-3xl font-black font-mono text-lime-300"
            >
              {ch}
            </span>
          ))}
        </div>
        <button
          onClick={copyCode}
          className="rounded-lg bg-zinc-800 hover:bg-zinc-700 px-4 py-1.5 text-sm font-semibold"
        >
          {copied ? 'Copied ✓' : 'Copy code'}
        </button>
        <p className="mt-3 text-xs text-zinc-500">
          Players open this app in another tab/window of this browser and enter the code.
        </p>
      </div>

      <div className="rounded-2xl bg-zinc-900/70 ring-1 ring-white/10 p-5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-bold">
            Players <span className="text-zinc-400 text-sm">({humans.length})</span>
          </h2>
          {bots.length > 0 && (
            <span className="text-sm text-zinc-400">
              + {bots.length} bot{bots.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <ul className="mt-3 space-y-2">
          {state.players.length === 0 && (
            <li className="text-zinc-500 text-sm italic">Waiting for players to join…</li>
          )}
          {state.players.map((p) => (
            <li key={p.id} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2">
              <span className="font-semibold">
                {p.name}
                {p.isBot && <span className="ml-2 text-[10px] uppercase rounded bg-zinc-700 px-1.5 py-0.5 text-zinc-300">bot</span>}
              </span>
              <span className="h-2.5 w-2.5 rounded-full bg-lime-400 animate-pulse" />
            </li>
          ))}
        </ul>
        {state.players.length === 0 && (
          <div className="mt-4 rounded-xl bg-cyan-500/10 ring-1 ring-cyan-400/40 p-4 text-sm text-cyan-200">
            <p className="font-bold">Testing solo?</p>
            <p className="mt-1 text-cyan-100/80">
              Hit <span className="font-bold">⚡ Quick Solo Test</span> below — it adds 3 bots and
              starts the game instantly. To play yourself, open this page in a{' '}
              <span className="font-bold">second tab</span> of this browser, type the room code
              above, and join as a player.
            </p>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={onQuickSolo}
            className="rounded-xl bg-cyan-500 hover:bg-cyan-400 px-4 py-2.5 text-sm font-black text-zinc-950 transition"
          >
            ⚡ Quick Solo Test
          </button>
          <button
            onClick={() => onAddBots(3)}
            className="rounded-xl bg-zinc-700 hover:bg-zinc-600 px-4 py-2.5 text-sm font-bold transition"
          >
            🤖 Add Mock Bots
          </button>
          <button
            onClick={onStart}
            disabled={state.players.length === 0}
            className="rounded-xl bg-lime-500 hover:bg-lime-400 disabled:opacity-30 disabled:cursor-not-allowed px-6 py-2.5 text-sm font-black text-zinc-950 transition"
          >
            ▶ Start {QUALIFIER_ROUND_COUNT}-Round Qualifier
          </button>
        </div>
      </div>

      <button
        onClick={() => setShowHelper((v) => !v)}
        className="text-sm text-cyan-400 hover:text-cyan-300"
      >
        {showHelper ? '▾ Hide hitbox helper' : '▸ Hitbox helper (define bug zones on an image)'}
      </button>
      {showHelper && <HitboxHelper />}
    </div>
  )
}

export function HitboxHelper() {
  const rounds = useMemo(() => getQualifierRounds(8), [])
  const [roundIdx, setRoundIdx] = useState(0)
  const round = rounds[roundIdx]
  const [zones, setZones] = useState(round.zones)
  const pointsRef = useRef([])
  const [pending, setPending] = useState([])

  function selectRound(i) {
    setRoundIdx(i)
    setZones(rounds[i].zones)
    pointsRef.current = []
    setPending([])
  }

  function addPoint(x, y) {
    const pts = [...pointsRef.current, { x, y }]
    if (pts.length === 2) {
      const x0 = Math.min(pts[0].x, pts[1].x)
      const y0 = Math.min(pts[0].y, pts[1].y)
      const w = Math.abs(pts[0].x - pts[1].x)
      const h = Math.abs(pts[0].y - pts[1].y)
      if (w > 0.005 && h > 0.005) {
        setZones((zs) => [...zs, { x: x0, y: y0, w, h, label: `zone-${zs.length + 1}` }])
      }
      pointsRef.current = []
      setPending([])
    } else {
      pointsRef.current = pts
      setPending(pts)
    }
  }

  const json = JSON.stringify({ id: round.id, image: round.image, zones, explanation: round.explanation, fix: round.fix }, null, 2)

  return (
    <div className="rounded-2xl bg-zinc-900/70 ring-1 ring-cyan-400/30 p-5 space-y-4">
      <p className="text-sm text-zinc-400">
        Click the image twice (top-left then bottom-right) to draw a bug zone, then copy the JSON
        into <code className="text-cyan-300">src/game/rounds.js</code>.
      </p>
      <select
        value={roundIdx}
        onChange={(e) => selectRound(Number(e.target.value))}
        className="rounded-lg bg-zinc-800 px-3 py-2 text-sm"
      >
        {rounds.map((r, i) => (
          <option key={r.id} value={i}>
            {r.id} — {r.topic}
          </option>
        ))}
      </select>
      <BugHuntImage round={{ ...round, zones: [...zones] }} interactive onShareClick={addPoint} showZones markers={pending.map((p) => ({ ...p, correct: true }))} />
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setZones(round.zones)} className="rounded-lg bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 text-sm">
          Reset
        </button>
        <button
          onClick={() => navigator.clipboard?.writeText(json)}
          className="rounded-lg bg-cyan-500 hover:bg-cyan-400 text-zinc-950 px-3 py-1.5 text-sm font-bold"
        >
          Copy JSON
        </button>
        {zones.map((z, i) => (
          <button
            key={i}
            onClick={() => setZones((zs) => zs.filter((_, j) => j !== i))}
            className="rounded bg-red-500/20 border border-red-500/50 px-2 py-1 text-xs text-red-300 hover:bg-red-500/30"
          >
            ✕ {z.label || `zone-${i + 1}`}
          </button>
        ))}
      </div>
      <pre className="max-h-40 overflow-auto rounded-lg bg-zinc-950 p-3 text-[11px] text-zinc-400 font-mono">{json}</pre>
    </div>
  )
}

export function HostQualifier({ state }) {
  const now = useNow(100)
  const q = state.qualifier
  const rounds = getQualifierRounds(QUALIFIER_ROUND_COUNT)
  const round = rounds[Math.min(q.roundIndex, rounds.length - 1)]

  if (q.roundPhase === 'feedback' && q.lastFeedback) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 py-6">
        <h2 className="text-2xl font-black text-center">
          Round {q.roundIndex + 1} — the bug, revealed
        </h2>
        <div className="text-center">
          <BugHuntImage round={round} showZones imageClass="max-h-[46vh]" />
        </div>
        <FeedbackCard feedback={q.lastFeedback} />
        <p className="text-center text-sm text-zinc-500">
          Next round in {Math.max(0, Math.ceil((q.endsAt - now) / 1000))}s…
        </p>
      </div>
    )
  }

  const secondsLeft = Math.max(0, (q.endsAt - now) / 1000)
  return (
    <div className="mx-auto max-w-3xl space-y-4 py-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-black">
          Round {q.roundIndex + 1}/{QUALIFIER_ROUND_COUNT}
        </h2>
        <span className="rounded-full bg-white/5 px-3 py-1 text-sm text-zinc-300">{round.topic}</span>
      </div>
      {q.roundPhase === 'countdown' ? (
        <div className="rounded-2xl bg-zinc-900/70 ring-1 ring-white/10 p-10 text-center">
          <p className="text-zinc-400">Get ready…</p>
          <p className="text-7xl font-black text-lime-300">
            {Math.max(0, Math.ceil((q.startedAt - now) / 1000))}
          </p>
          <p className="mt-2 text-sm text-zinc-500">Players: {state.players.map((p) => p.name).join(', ')}</p>
        </div>
      ) : (
        <>
          <TimerBar secondsLeft={secondsLeft} totalSeconds={ROUND_SECONDS} />
          <div className="text-center">
            <BugHuntImage round={round} imageClass="max-h-[52vh]" />
          </div>
          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {state.players.map((p) => {
              const fin = q.finishes[p.id]
              const lock = (q.locks || {})[p.id] > now
              return (
                <li
                  key={p.id}
                  className={`rounded-lg px-3 py-2 text-sm flex justify-between ring-1 ${
                    fin
                      ? 'bg-lime-500/10 ring-lime-400/40 text-lime-300'
                      : lock
                        ? 'bg-red-500/10 ring-red-500/40 text-red-300'
                        : 'bg-white/5 ring-white/10'
                  }`}
                >
                  <span className="font-semibold truncate">{p.name}</span>
                  <span className="font-mono">{fin ? formatSeconds(fin.timeSec) : lock ? 'miss' : '…'}</span>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}

export function FeedbackCard({ feedback }) {
  const { bug, standings } = feedback
  return (
    <div className="rounded-2xl bg-zinc-900/70 ring-1 ring-white/10 p-5 space-y-3">
      <h3 className="font-black text-red-400">Why it's wrong</h3>
      <p className="text-sm text-zinc-200">{bug.explanation}</p>
      <p className="text-sm">
        <span className="font-bold text-lime-300">Fix:</span> {bug.fix}
      </p>
      <div className="pt-2 border-t border-white/10">
        <p className="text-xs uppercase tracking-widest text-zinc-500 mb-2">Running total</p>
        <ol className="space-y-1 text-sm">
          {standings.slice(0, 5).map((row) => (
            <li key={row.playerId} className="flex justify-between">
              <span>
                #{row.seed} {row.name}
              </span>
              <span className="font-mono">{formatSeconds(row.totalSec)}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

export function TimerBar({ secondsLeft, totalSeconds }) {
  const pct = Math.max(0, Math.min(100, (secondsLeft / totalSeconds) * 100))
  const danger = secondsLeft <= 5
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 h-3 rounded-full bg-white/10 overflow-hidden">
        <div
          className={`h-full rounded-full transition-[width] duration-100 ${danger ? 'bg-red-500' : 'bg-lime-400'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={`font-mono font-bold ${danger ? 'text-red-400' : 'text-zinc-200'}`}>
        {secondsLeft.toFixed(1)}s
      </span>
    </div>
  )
}

export function HostLeaderboard({ state, onProceed, onBackToLobby }) {
  return (
    <div className="mx-auto max-w-3xl space-y-6 py-8">
      <h1 className="text-3xl font-black text-center">🏁 Qualifier Results</h1>
      <LeaderboardTable totals={state.totals} qualifierCount={QUALIFIER_ROUND_COUNT} />
      <div className="flex justify-center gap-3">
        <button
          onClick={onProceed}
          className="rounded-xl bg-lime-500 hover:bg-lime-400 px-8 py-3 font-black text-zinc-950 transition"
        >
          Proceed to Bracket →
        </button>
        <button
          onClick={onBackToLobby}
          className="rounded-xl bg-zinc-700 hover:bg-zinc-600 px-6 py-3 font-bold transition"
        >
          Replay Qualifier
        </button>
      </div>
    </div>
  )
}
