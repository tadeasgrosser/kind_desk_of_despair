function createBroadcastChannelTransport(roomCode, onMessage) {
  const channel = new BroadcastChannel(`pybug-hunt:${roomCode}`)
  channel.onmessage = (event) => {
    if (event.data) onMessage(event.data)
  }
  return {
    kind: 'broadcast',
    send(message) {
      try {
        channel.postMessage(message)
      } catch {
        channel.postMessage({ kind: 'error', payload: 'state not serializable' })
      }
    },
    close() {
      channel.close()
    },
  }
}

function createStorageTransport(roomCode, onMessage) {
  let storage = null
  try {
    storage = window.localStorage
  } catch {
    storage = null
  }
  if (!storage) {
    return { kind: 'none', send() {}, close() {} }
  }
  const key = `pybug-hunt:${roomCode}`
  const sid = Math.random().toString(36).slice(2)
  const handler = (event) => {
    if (event.key !== key || !event.newValue) return
    try {
      const msg = JSON.parse(event.newValue)
      if (msg && msg._sid !== sid) onMessage(msg)
    } catch {
      /* ignore malformed payloads */
    }
  }
  window.addEventListener('storage', handler)
  return {
    kind: 'storage',
    send(message) {
      try {
        storage.setItem(
          key,
          JSON.stringify({ ...message, _sid: sid, _n: `${Date.now()}_${Math.random()}` }),
        )
      } catch {
        /* storage unavailable (disabled or full); message is dropped */
      }
    },
    close() {
      window.removeEventListener('storage', handler)
    },
  }
}

export function createLocalTransport({ roomCode, onMessage }) {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      return createBroadcastChannelTransport(roomCode, onMessage)
    }
  } catch {
    /* fall through to storage transport */
  }
  return createStorageTransport(roomCode, onMessage)
}
