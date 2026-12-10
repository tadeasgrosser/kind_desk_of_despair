import { formatSeconds } from '../game/scoring.js'

export default function LeaderboardTable({ totals, qualifierCount, highlightId }) {
  return (
    <div className="overflow-x-auto rounded-2xl ring-1 ring-white/10 bg-zinc-900/60">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-zinc-400 uppercase text-xs tracking-wider">
            <th className="px-4 py-3">Seed</th>
            <th className="px-4 py-3">Player</th>
            <th className="px-4 py-3 text-right">Total</th>
            <th className="px-4 py-3 text-right">Misclicks</th>
            <th className="px-4 py-3">Rounds</th>
          </tr>
        </thead>
        <tbody>
          {totals.map((row) => (
            <tr
              key={row.playerId}
              className={`border-t border-white/5 ${row.playerId === highlightId ? 'bg-lime-500/10' : ''} ${
                row.seed === 1 ? 'text-lime-300 font-bold' : ''
              }`}
            >
              <td className="px-4 py-3 font-mono">
                {row.seed === 1 ? '🏆 ' : ''}#{row.seed}
              </td>
              <td className="px-4 py-3">
                {row.name}
                {row.isBot && <span className="ml-2 text-[10px] uppercase rounded bg-zinc-700 px-1.5 py-0.5 text-zinc-300">bot</span>}
              </td>
              <td className="px-4 py-3 text-right font-mono">{formatSeconds(row.totalSec)}</td>
              <td className="px-4 py-3 text-right font-mono text-red-400">{row.misclicks}</td>
              <td className="px-4 py-3">
                <div className="flex gap-1.5">
                  {row.perRound.map((t, i) => (
                    <span
                      key={i}
                      title={`Round ${i + 1}`}
                      className={`rounded px-1.5 py-0.5 font-mono text-[11px] ${
                        i < qualifierCount ? 'bg-white/5 text-zinc-300' : 'bg-white/5 text-zinc-600'
                      }`}
                    >
                      {i + 1}: {t === null || t === undefined ? '—' : t.toFixed(1)}
                    </span>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
