import { useState } from 'react'
import { QUALIFIER_ROUND_COUNT, ROUND_SECONDS } from '../game/constants.js'
import { getQualifierRounds } from '../game/rounds.js'
import { formatSeconds } from '../game/scoring.js'
import { normalizeRoomCode } from '../game/roomCode.js'
import { useNow } from '../net/useGameRoom.js'
import BugHuntImage from './BugHuntImage.jsx'
import LeaderboardTable from './Leaderboard.jsx'
import { FeedbackCard, TimerBar } from './HostViews.jsx'

export function JoinScreen({ onJoin }) {
  const [code, setCode] = useState('')
  const [name, setName] = useState('')

  const valid = code.length === 5 && name.trim().length >= 2

  return (
    <div className="mx-auto max-w-md space-y-6 py-12">
      <h1 className="text-3xl font-black text-center">
        🐛 Python <span className="text-lime-300">Bug Hunt</span>
      </h1>
      <div className="rounded-2xl bg-zinc-900/70 ring-1 ring-white/10 p-6 space-y-4">
        <div>
          <label className="text-xs uppercase tracking-widest text-zinc-400">Room code</label>
          <input
            value={code}
            onChange={(e) => setCode(normalizeRoomCode(e.target.value))}
            placeholder="ABCDE"
            autoFocus
            className="mt-1 w-full rounded-xl bg-zinc-800 ring-1 ring-white/10 focus:ring-lime-400 outline-none px-4 py-3 text-2xl font-black font-mono tracking-[0.4em] uppercase text-center"
          />
        </div>
        <div>
          <label className="text-xs uppercase tracking-widest text-zinc-400">Nickname</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value.slice(0, 14))}
            placeholder="py_ninja"
            className="mt-1 w-full rounded-xl bg-zinc-800 ring-1 ring-white/10 focus:ring-lime-400 outline-none px-4 py-3 text-lg font-semibold"
          />
        </div>
        <button
          disabled={!valid}
          onClick={() => onJoin(code, name.trim())}
          className="w-full rounded-xl bg-lime-500 hover:bg-lime-400 disabled:opacity-30 disabled:cursor-not-allowed px-6 py-3 font-black text-zinc-950 transition"
        >
          Join Room
        </button>
      </div>
      <p className="text-center text-xs text-zinc-500">
        Ask your teacher for the 5-letter code shown on the host screen.
      </p>
    </div>
  )
}

export function PlayerGame({ snapshot, myId, sendClick }) {
  const now = useNow(100)

  if (!snapshot) {
    return (
      <div className="py-20 text-center space-y-3">
        <p className="text-2xl font-bold animate-pulse">Connecting to room…</p>
        <p className="text-sm text-zinc-500">Make sure the host tab is open in this browser.</p>
      </div>
    )
  }

  if (snapshot.phase === 'lobby') {
    return (
      <div className="mx-auto max-w-md space-y-6 py-16 text-center">
        <p className="text-xs uppercase tracking-widest text-zinc-400">Joined</p>
        <p className="text-4xl font-black">You're in! 🎉</p>
        <p className="text-zinc-400">
          Room <span className="font-mono font-bold text-lime-300">{snapshot.roomCode}</span> — waiting
          for the host to start…
        </p>
        <div className="rounded-2xl bg-zinc-900/70 ring-1 ring-white/10 p-5 text-left">
          <p className="text-xs uppercase tracking-widest text-zinc-500 mb-2">
            Players ({snapshot.players.length})
          </p>
          <ul className="space-y-1.5">
            {snapshot.players.map((p) => (
              <li key={p.id} className={`font-semibold ${p.id === myId ? 'text-lime-300' : ''}`}>
                {p.id === myId ? '★ ' : ''}
                {p.name}
                {p.isBot && <span className="ml-2 text-[10px] uppercase rounded bg-zinc-700 px-1.5 py-0.5 text-zinc-300">bot</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    )
  }

  if (snapshot.phase === 'qualifier') return <PlayerQualifier snapshot={snapshot} myId={myId} sendClick={sendClick} now={now} />

  if (snapshot.phase === 'leaderboard') {
    return (
      <div className="mx-auto max-w-3xl space-y-6 py-8">
        <h1 className="text-3xl font-black text-center">🏁 Final Standings</h1>
        <LeaderboardTable totals={snapshot.totals} qualifierCount={QUALIFIER_ROUND_COUNT} highlightId={myId} />
        <p className="text-center text-sm text-zinc-500">Waiting for the host to start the bracket…</p>
      </div>
    )
  }

  if (snapshot.phase === 'bracket') {
    return (
      <div className="py-16 text-center space-y-3">
        <p className="text-6xl">⚔️</p>
        <p className="text-2xl font-black">Bracket coming up next…</p>
      </div>
    )
  }

  return null
}

function PlayerQualifier({ snapshot, myId, sendClick, now }) {
  const q = snapshot.qualifier
  const rounds = getQualifierRounds(QUALIFIER_ROUND_COUNT)
  const round = rounds[Math.min(q.roundIndex, rounds.length - 1)]
  const myResult = (snapshot.roundResults[myId] || {})[q.roundIndex]
  const finished = q.finishes[myId]
  const locked = (q.locks || {})[myId] > now

  if (q.roundPhase === 'feedback' && q.lastFeedback) {
    const myClick = myResult?.click
    const markers = []
    if (myClick && !myResult.correct) markers.push({ ...myClick, correct: false })
    return (
      <div className="mx-auto max-w-3xl space-y-4 py-6">
        <h2 className="text-2xl font-black text-center">
          {myResult?.correct ? '✅ Found it!' : '❌ Missed it'}
          <span className="text-zinc-500 text-lg font-semibold"> — Round {q.roundIndex + 1}</span>
        </h2>
        {myResult?.correct ? (
          <p className="text-center text-lime-300 font-bold">
            Your time: {formatSeconds(myResult.timeSec)}
            {myResult.misclicks > 0 && (
              <span className="text-red-400"> (incl. +{myResult.penaltySec.toFixed(1)}s penalties)</span>
            )}
          </p>
        ) : myClick ? (
          <p className="text-center text-zinc-300 text-sm">
            You clicked the red marker below — that wasn't the buggy part. Here's the reasoning:
          </p>
        ) : (
          <p className="text-center text-zinc-300 text-sm">Time ran out before you found it. Here's the reasoning:</p>
        )}
        <div className="text-center">
          <BugHuntImage
            round={round}
            showZones
            markers={[...markers, ...(myClick && !myResult.correct ? [] : [])]}
            imageClass="max-h-[46vh]"
          />
        </div>
        <FeedbackCard feedback={q.lastFeedback} />
      </div>
    )
  }

  if (q.roundPhase === 'countdown') {
    return (
      <div className="py-20 text-center">
        <p className="text-zinc-400">Round {q.roundIndex + 1} starting…</p>
        <p className="text-8xl font-black text-lime-300">{Math.max(0, Math.ceil((q.startedAt - now) / 1000))}</p>
      </div>
    )
  }

  const secondsLeft = Math.max(0, (q.endsAt - now) / 1000)

  return (
    <div className="mx-auto max-w-3xl space-y-4 py-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-black">
          Round {q.roundIndex + 1}/{QUALIFIER_ROUND_COUNT}
        </h2>
        <span className="rounded-full bg-white/5 px-3 py-1 text-sm text-zinc-300">{round.topic}</span>
      </div>
      <TimerBar secondsLeft={secondsLeft} totalSeconds={ROUND_SECONDS} />
      <div className="text-center">
        <BugHuntImage
          round={round}
          interactive
          locked={locked || !!finished}
          flashKey={myResult?.misclicks || 0}
          markers={
            myResult?.click && !myResult.correct && !finished
              ? [{ ...myResult.click, correct: false }]
              : []
          }
          onShareClick={(x, y) => sendClick(x, y)}
          imageClass="max-h-[55vh]"
        />
      </div>
      <div className="flex items-center justify-center gap-4 text-sm">
        {finished ? (
          <span className="font-bold text-lime-300">
            ✅ Locked in {formatSeconds(finished.timeSec)} — waiting for others…
          </span>
        ) : (
          <>
            <span className="text-zinc-400">
              Tap the buggy part of the code!
            </span>
            <span className="text-red-400 font-mono">
              ✕ {myResult?.misclicks || 0}/3 misses
            </span>
            {myResult?.penaltySec > 0 && (
              <span className="text-red-400 font-mono">+{myResult.penaltySec.toFixed(1)}s</span>
            )}
          </>
        )}
      </div>
    </div>
  )
}
