const BOT_NAMES = ['PyBoi', 'LoopLord', 'NoneBot', 'SyntaxSam', 'BoolBae', 'Indentix', 'Floaty', 'Semicolon']

export function createBots(count) {
  const bots = []
  for (let i = 0; i < count; i += 1) {
    const id = `bot_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 6)}`
    bots.push({ id, name: `${BOT_NAMES[i % BOT_NAMES.length]}${i >= BOT_NAMES.length ? i : ''}`, isBot: true })
  }
  return bots
}

export function planBotRound(bot, round, startedAt, roundMs) {
  const events = []
  const rand = Math.random()
  const skill = 0.55 + Math.random() * 0.35
  const findsIt = rand < skill
  const solveDelay = 2500 + Math.random() * Math.max(500, roundMs - 5000)
  const zone = round.zones[Math.floor(Math.random() * round.zones.length)]
  const jitter = () => (Math.random() - 0.5) * Math.min(zone.w, 0.06)
  const point = {
    x: zone.x + zone.w / 2 + jitter(),
    y: zone.y + zone.h / 2 + jitter(),
  }

  if (!findsIt && Math.random() < 0.7) {
    events.push({ at: startedAt + 1500 + Math.random() * 4000, point: awayPoint(round.zones) })
  }
  if (findsIt) {
    events.push({ at: startedAt + solveDelay, point })
  } else if (Math.random() < 0.5) {
    events.push({ at: startedAt + 5000 + Math.random() * 6000, point: awayPoint(round.zones) })
  }
  return events
}

function awayPoint(zones) {
  for (let tries = 0; tries < 20; tries += 1) {
    const p = { x: 0.05 + Math.random() * 0.9, y: 0.05 + Math.random() * 0.9 }
    const inside = zones.some(
      (z) => p.x > z.x - 0.06 && p.x < z.x + z.w + 0.06 && p.y > z.y - 0.06 && p.y < z.y + z.h + 0.06,
    )
    if (!inside) return p
  }
  return { x: 0.95, y: 0.95 }
}
