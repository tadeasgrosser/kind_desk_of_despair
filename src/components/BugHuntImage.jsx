import { useEffect, useRef, useState } from 'react'

export default function BugHuntImage({
  round,
  interactive = false,
  onShareClick,
  showZones = false,
  markers = [],
  locked = false,
  flashKey = 0,
  imageClass = 'max-h-[58vh]',
}) {
  const frameRef = useRef(null)
  const [flashing, setFlashing] = useState(false)

  useEffect(() => {
    if (!flashKey) return
    setFlashing(true)
    const t = setTimeout(() => setFlashing(false), 1500)
    return () => clearTimeout(t)
  }, [flashKey])

  function handleClick(e) {
    if (!interactive || locked) return
    const rect = frameRef.current.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width
    const y = (e.clientY - rect.top) / rect.height
    onShareClick?.(x, y)
  }

  return (
    <div
      ref={frameRef}
      className={`relative inline-block rounded-xl ring-1 ring-white/10 overflow-hidden bg-zinc-900 ${
        flashing ? 'animate-bug-flash ring-red-500' : ''
      }`}
    >
      <img
        src={round.image}
        alt={`Faulty Python code — ${round.topic}`}
        draggable={false}
        className={`block w-auto ${imageClass} max-w-full select-none pointer-events-none`}
      />
      <div
        className={`absolute inset-0 ${interactive && !locked ? 'cursor-crosshair' : ''}`}
        onClick={handleClick}
      >
        {showZones &&
          (round.zones || []).map((z, i) => (
            <div
              key={i}
              className="absolute animate-bug-pulse rounded-md border-2 border-red-500 bg-red-500/20"
              style={{
                left: `${z.x * 100}%`,
                top: `${z.y * 100}%`,
                width: `${z.w * 100}%`,
                height: `${z.h * 100}%`,
              }}
            >
              <span className="absolute -top-6 left-0 whitespace-nowrap rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {z.label || 'bug'}
              </span>
            </div>
          ))}
        {markers.map((m, i) => (
          <div
            key={i}
            className={`absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${
              m.correct ? 'border-lime-400 bg-lime-400/30' : 'border-red-500 bg-red-500/30'
            }`}
            style={{ left: `${m.x * 100}%`, top: `${m.y * 100}%` }}
          />
        ))}
        {locked && (
          <div className="absolute inset-0 flex items-center justify-center bg-red-950/40 backdrop-blur-[1px]">
            <span className="rounded-lg bg-red-600 px-4 py-2 text-lg font-black text-white shadow-lg">
              +3.0s PENALTY
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
