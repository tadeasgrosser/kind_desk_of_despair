import {
  CLICK_TOLERANCE,
  DNF_TIME,
  LOCKOUT_MS,
  MAX_MISCLICKS,
  PENALTY_SECONDS,
  ROUND_SECONDS,
} from './constants.js'

export function isInsideZones(x, y, zones, tolerance = CLICK_TOLERANCE) {
  return (zones || []).some(
    (z) =>
      x >= z.x - tolerance &&
      x <= z.x + z.w + tolerance &&
      y >= z.y - tolerance &&
      y <= z.y + z.h + tolerance,
  )
}

export function capTime(penaltySec) {
  return Math.max(ROUND_SECONDS, ROUND_SECONDS + penaltySec)
}

export function evaluateClick({ x, y, zones, elapsedSec, penaltySec = 0, misclicks = 0, now }) {
  const elapsed = Math.max(0, Number(elapsedSec) || 0)
  const hit = isInsideZones(x, y, zones)

  if (hit) {
    return {
      correct: true,
      finished: true,
      timeSec: round2(elapsed + penaltySec),
      misclicks,
      penaltySec,
      reason: 'found',
      lockedUntil: 0,
    }
  }

  const nextMisclicks = misclicks + 1
  const nextPenalty = penaltySec + PENALTY_SECONDS
  const outOfTime = elapsed + nextPenalty >= ROUND_SECONDS
  const outOfTries = nextMisclicks >= MAX_MISCLICKS

  if (outOfTime || outOfTries) {
    return {
      correct: false,
      finished: true,
      timeSec: round2(capTime(nextPenalty)),
      misclicks: nextMisclicks,
      penaltySec: nextPenalty,
      reason: outOfTries ? 'max-misclicks' : 'penalty-cap',
      lockedUntil: 0,
      click: { x, y },
    }
  }

  return {
    correct: false,
    finished: false,
    timeSec: null,
    misclicks: nextMisclicks,
    penaltySec: nextPenalty,
    reason: 'miss',
    lockedUntil: now + LOCKOUT_MS,
    click: { x, y },
  }
}

export function timeoutResult(penaltySec = 0, misclicks = 0) {
  return {
    correct: false,
    finished: true,
    timeSec: round2(capTime(penaltySec)),
    misclicks,
    penaltySec,
    reason: 'timeout',
  }
}

export function dnfResult() {
  return { correct: false, finished: true, timeSec: DNF_TIME, misclicks: MAX_MISCLICKS, penaltySec: DNF_TIME - ROUND_SECONDS, reason: 'dnf' }
}

export function round2(n) {
  return Math.round(n * 100) / 100
}

export function computeStandings(players, roundResults, roundsPlayed) {
  const rows = players.map((p) => {
    const perRound = []
    let total = 0
    let misclicks = 0
    let allFound = true
    for (let i = 0; i < roundsPlayed; i += 1) {
      const r = (roundResults[p.id] || {})[i]
      const res = r || dnfResult()
      perRound.push(res.timeSec)
      total += res.timeSec
      misclicks += res.misclicks || 0
      if (!res.correct) allFound = false
    }
    return {
      playerId: p.id,
      name: p.name,
      isBot: !!p.isBot,
      perRound: perRound.map(round2),
      totalSec: round2(total),
      misclicks,
      allFound,
    }
  })

  rows.sort((a, b) => a.totalSec - b.totalSec || a.misclicks - b.misclicks || a.name.localeCompare(b.name))
  rows.forEach((row, i) => {
    row.seed = i + 1
  })
  return rows
}

export function formatSeconds(s) {
  if (s === null || s === undefined || Number.isNaN(s)) return '—'
  return `${s.toFixed(2)}s`
}
