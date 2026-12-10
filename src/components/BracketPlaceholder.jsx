export default function BracketPlaceholder({ onBackToLobby, isHost }) {
  return (
    <div className="mx-auto max-w-xl text-center space-y-6 py-10">
      <div className="text-6xl">⚔️</div>
      <h2 className="text-3xl font-black">1v1 Knockout Bracket</h2>
      <p className="text-zinc-400">
        Qualifier seeds are locked in. This slot is ready for the bracket module: seeded 1v1 duels,
        a best-of-3 grand final, and spectator-only rooms.
      </p>
      <div className="rounded-xl bg-zinc-900/70 ring-1 ring-white/10 p-4 text-left text-sm text-zinc-300 font-mono">
        <p>next: src/game/bracket.js</p>
        <p>next: phases BRACKET_DUEL → BRACKET_FINAL</p>
        <p>seeds: state.totals (already ranked)</p>
      </div>
      {isHost && (
        <button
          onClick={onBackToLobby}
          className="rounded-xl bg-zinc-700 hover:bg-zinc-600 px-6 py-3 font-bold transition"
        >
          ← Back to Lobby
        </button>
      )}
    </div>
  )
}
