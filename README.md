# 🐛 Python Bug Hunt

A fast, dark-mode, multiplayer bug-hunting game for 14–17 year olds learning Python basics
(int, float, str, bool, and/or/not, if/elif/else, for, while). Players see a screenshot of
faulty Python code with the mistake marked in red — the first one to tap the buggy part wins
the round with the fastest time.

Built with **Vite + React 18 + Tailwind CSS 4**.

## Run it

### Option A — no install at all (double-click)

A ready-to-run, self-contained build is committed at **`standalone/index.html`** (all JS/CSS
inlined; images next to it in `standalone/rounds/`).

1. Download the repo (**Code → Download ZIP**) and unzip it — or just save the
   `standalone/` folder.
2. Double-click `standalone/index.html`. That's it — no Node, no npm, no admin rights.
3. Host in one tab, join in another tab of the same browser, as usual.

Regenerate it after code changes with `npm run build:standalone`. When opened from a file,
tabs communicate via a `localStorage` fallback if `BroadcastChannel` is unavailable.

### Option B — dev mode

```bash
npm install
npm run dev        # open the printed URL in two tabs: one Host, one Player
npm run test       # unit tests (scoring, reducer, room codes)
npm run build      # production build
```

## How to play (solo test in 30 seconds)

1. Open the app → **Host a Room**. A 5-character room code appears (no 0/O/1/I).
2. Click **🤖 Add Mock Bots** to spawn 3 simulated players.
3. Open the app in a **second tab** → enter the code + nickname → **Join Room**.
4. Click **▶ Start 5-Round Qualifier**.
5. Each round: 15s timer, tap the red-marked bug. Wrong tap = +3.0s and a 1.5s lockout;
   3 misses or timeout = capped time. After each round the bug is revealed with an
   explanation. After round 5: total-time leaderboard, ranked seeds, misclick tie-breaker,
   and a **Proceed to Bracket** state.

> Multiplayer today runs over `BroadcastChannel`, so host and players must be tabs/windows of
> the same browser. The transport is a single small module (`src/net/transport.js`) with a
> `send()`/`onMessage()` interface — swapping in Firebase, WebSocket, or PeerJS later is a
> one-file change (see "Architecture" below).

## Adding your own code images and bug zones

All round data lives in **one file: `src/game/rounds.js`**. Each round entry:

```js
{
  id: 'round-1',
  topic: 'int / float · division',
  image: '/rounds/round-1.jpg',          // put the file in public/rounds/
  zones: [                                // clickable bug areas, normalized 0..1
    { x: 0.3065, y: 0.1625, w: 0.077, h: 0.2067, label: 'b = 0' },
  ],
  explanation: 'Shown after the round: WHY the red-marked code is wrong.',
  fix: 'Shown after the round: how to fix it.',
}
```

- `x`, `y` = top-left corner of the zone as a fraction of the **full image**
  (0,0 = top-left, 1,1 = bottom-right). `w`, `h` = zone size in the same units.
- A click counts as correct if it lands inside any zone (+ a small tolerance,
  `CLICK_TOLERANCE` in `src/game/constants.js`). Add several zones if more than one
  answer should be accepted.
- The 8 screenshots currently shipped (`public/rounds/round-1.jpg` … `round-8.jpg`) already
  have zones measured from their red markings; the first 5 run in the qualifier, the rest are
  spares — reorder or replace entries freely.
- `public/rounds/placeholder.svg` + the `PLACEHOLDER_ROUND` entry are a ready fallback:
  point any round's `image` at it to test coordinate math before your real screenshots land.

**No measuring by hand:** the Host Lobby has a built-in **Hitbox helper** — pick a round,
click the image twice (top-left, bottom-right) for each bug zone, then **Copy JSON** and paste
the zones into `rounds.js`.

To change game feel, everything tunable is in `src/game/constants.js`
(round length, penalty, lockout, misclick limit, feedback duration, round count…).

## Architecture (built for the bracket / final / spectator phases)

```
src/
  game/          ← pure, UI-free logic (unit-tested)
    constants.js    all tuning knobs
    roomCode.js     code generation/validation
    rounds.js       round assets + bug zones + explanations   ← EDIT THIS for new rounds
    scoring.js      click evaluation, penalties, caps, standings
    reducer.js      game state machine (lobby → qualifier → leaderboard → bracket)
    bots.js         mock players for solo testing
  net/
    transport.js    message transport (BroadcastChannel today; WebSocket/Firebase tomorrow)
    useGameRoom.js  React bindings: useHostRoom (authority) / usePlayerRoom (views snapshot)
  components/   ← dumb UI: image + hitbox overlay, timer, lobby, leaderboard, feedback
```

The **host tab is the authoritative game server**; player tabs send intents
(`hello`, `click`, `ping`) and render broadcast snapshots. Adding the next phases means:

- **1v1 knockout bracket**: new `src/game/bracket.js` consuming `state.totals` (already
  seeded 1–N) and new phases in `reducer.js` — the UI just renders whatever phase is set.
- **Best-of-3 final**: reuse the same qualifier machinery with a 2-player `players` list and
  `QUALIFIER_ROUND_COUNT = 3` semantics, or a small variant reducer.
- **Spectator mode**: spectators are players who never send `click` — add a
  `role: 'spectator'` flag on `hello` and render read-only views from the same snapshots.
- **Real cross-device multiplayer**: replace `createLocalTransport` in
  `src/net/transport.js` with a Firebase Realtime DB / WebSocket relay keeping the same
  message envelope (`{ kind, from, payload }`). No component or logic file changes.

## Scoring rules (summary)

- Correct click → round time = elapsed seconds since round start + accrued penalties.
- Wrong click → +3.0s penalty, input locked 1.5s.
- 3 misses or timer expiry → round capped at 15s + penalties.
- Missed a round entirely (late join) → DNF cap (15s + 3×3s = 24s).
- Leaderboard: lowest total wins; ties broken by fewer misclicks, then name.
