import { useState } from 'react'
import { generateRoomCode } from './game/roomCode.js'
import { useHostRoom, usePlayerRoom } from './net/useGameRoom.js'
import { HostLobby, HostLeaderboard, HostQualifier } from './components/HostViews.jsx'
import { JoinScreen, PlayerGame } from './components/PlayerViews.jsx'
import BracketPlaceholder from './components/BracketPlaceholder.jsx'

export default function App() {
  const [role, setRole] = useState(null)
  const [roomCode, setRoomCode] = useState('')
  const [playerName, setPlayerName] = useState('')

  if (role === 'host') return <HostApp roomCode={roomCode} onLeave={() => setRole(null)} />
  if (role === 'player') return <PlayerApp roomCode={roomCode} name={playerName} onLeave={() => setRole(null)} />

  return (
    <div className="min-h-full flex flex-col">
      <Menu
        onHost={() => {
          setRoomCode(generateRoomCode())
          setRole('host')
        }}
        onJoin={(code, name) => {
          setRoomCode(code)
          setPlayerName(name)
          setRole('player')
        }}
      />
    </div>
  )
}

function Menu({ onHost, onJoin }) {
  return (
    <div className="flex-1 flex flex-col">
      <header className="py-10 text-center">
        <h1 className="text-4xl font-black tracking-tight">
          🐛 Python <span className="text-lime-300">Bug Hunt</span>
        </h1>
        <p className="mt-2 text-zinc-400">Spot the bug. Tap fast. Climb the bracket.</p>
      </header>
      <JoinScreen onJoin={onJoin} />
      <div className="mx-auto max-w-md w-full px-4 pb-12">
        <div className="flex items-center gap-3 text-zinc-600 text-xs uppercase tracking-widest">
          <span className="flex-1 h-px bg-white/10" />or<span className="flex-1 h-px bg-white/10" />
        </div>
        <button
          onClick={onHost}
          className="mt-4 w-full rounded-xl ring-1 ring-lime-400/40 hover:bg-lime-500/10 px-6 py-3 font-black text-lime-300 transition"
        >
          🎮 Host a Room
        </button>
      </div>
    </div>
  )
}

function HostApp({ roomCode, onLeave }) {
  const { state, addBots, startQualifier, proceedToBracket, backToLobby } = useHostRoom({ roomCode })
  const quickSolo = () => {
    addBots(3)
    startQualifier()
  }

  if (state.phase === 'qualifier') return <HostQualifier state={state} />
  if (state.phase === 'leaderboard')
    return <HostLeaderboard state={state} onProceed={proceedToBracket} onBackToLobby={backToLobby} />
  if (state.phase === 'bracket') return <BracketPlaceholder isHost onBackToLobby={backToLobby} />
  return (
    <HostLobby
      state={state}
      roomCode={roomCode}
      onAddBots={addBots}
      onStart={startQualifier}
      onQuickSolo={quickSolo}
      onLeave={onLeave}
    />
  )
}

function PlayerApp({ roomCode, name, onLeave }) {
  const { snapshot, connected, failed, sendClick, myId } = usePlayerRoom({ roomCode, name })

  if (failed && !connected) {
    return (
      <div className="mx-auto max-w-md py-20 text-center space-y-4">
        <p className="text-4xl">🔍</p>
        <p className="text-xl font-bold">Room {roomCode} not found</p>
        <p className="text-sm text-zinc-500">
          The host must open this app in a tab of this same browser and create the room first.
        </p>
        <button onClick={onLeave} className="rounded-xl bg-zinc-700 hover:bg-zinc-600 px-6 py-2.5 font-bold">
          ← Back
        </button>
      </div>
    )
  }

  return (
    <div className="min-h-full">
      <button
        onClick={onLeave}
        className="fixed top-3 right-3 z-50 text-xs text-zinc-500 hover:text-zinc-300"
      >
        leave
      </button>
      <PlayerGame snapshot={snapshot} myId={myId} sendClick={sendClick} />
    </div>
  )
}
