export function createLocalTransport({ roomCode, onMessage }) {
  const channel = new BroadcastChannel(`pybug-hunt:${roomCode}`)
  channel.onmessage = (event) => {
    if (event.data) onMessage(event.data)
  }
  return {
    kind: 'local',
    send(message) {
      try {
        channel.postMessage(message)
      } catch {
        channel.postMessage({ kind: "error", payload: "state not serializable" })
      }
    },
    close() {
      channel.close()
    },
  }
}
