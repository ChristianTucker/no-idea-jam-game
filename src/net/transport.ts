export interface GameTransport {
  send(data: Uint8Array): void
  close(): void
  readonly type: 'webtransport' | 'websocket'
  onMessage: ((data: Uint8Array) => void) | null
  onClose: (() => void) | null
}

// WebTransport sends length-prefixed frames: [2 bytes BE uint16 len][payload]
function frameMessage(data: Uint8Array): Uint8Array {
  const frame = new Uint8Array(2 + data.length)
  const view = new DataView(frame.buffer)
  view.setUint16(0, data.length)
  frame.set(data, 2)
  return frame
}

async function tryWebTransport(): Promise<GameTransport | null> {
  if (!('WebTransport' in window)) return null

  try {
    // Fetch cert hash from server for self-signed dev cert
    const res = await fetch('/api/cert-hash')
    if (!res.ok) return null
    const { hash } = await res.json() as { hash: string }

    // Convert hex hash to Uint8Array
    const hashBytes = new Uint8Array(
      hash.match(/.{2}/g)!.map((b: string) => parseInt(b, 16)),
    )

    const wt = new WebTransport(`https://localhost:8443/wt`, {
      serverCertificateHashes: [{
        algorithm: 'sha-256',
        value: hashBytes.buffer,
      }],
    })

    await wt.ready

    // Open a bidirectional stream for reliable messaging
    const stream = await wt.createBidirectionalStream()
    const writer = stream.writable.getWriter()
    const reader = stream.readable.getReader()

    const transport: GameTransport = {
      type: 'webtransport',
      onMessage: null,
      onClose: null,

      send(data: Uint8Array) {
        writer.write(frameMessage(data))
      },

      close() {
        writer.close()
        wt.close()
      },
    }

    // Read loop in background
    ;(async () => {
      try {
        // Read length-prefixed frames
        let buffer = new Uint8Array(0)
        while (true) {
          const { value, done } = await reader.read()
          if (done) break
          // Append to buffer
          const next = new Uint8Array(buffer.length + value.length)
          next.set(buffer)
          next.set(value, buffer.length)
          buffer = next
          // Process complete frames
          while (buffer.length >= 2) {
            const view = new DataView(buffer.buffer, buffer.byteOffset)
            const msgLen = view.getUint16(0)
            if (buffer.length < 2 + msgLen) break
            const msg = buffer.slice(2, 2 + msgLen)
            buffer = buffer.slice(2 + msgLen)
            transport.onMessage?.(msg)
          }
        }
      } catch {
        // stream closed
      }
      transport.onClose?.()
    })()

    return transport
  } catch {
    return null
  }
}

function connectWebSocket(): Promise<GameTransport> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://${location.host}/ws`)
    ws.binaryType = 'arraybuffer'

    ws.addEventListener('open', () => {
      const transport: GameTransport = {
        type: 'websocket',
        onMessage: null,
        onClose: null,

        send(data: Uint8Array) {
          ws.send(data)
        },

        close() {
          ws.close()
        },
      }

      ws.addEventListener('message', (e) => {
        transport.onMessage?.(new Uint8Array(e.data as ArrayBuffer))
      })

      ws.addEventListener('close', () => {
        transport.onClose?.()
      })

      resolve(transport)
    })

    ws.addEventListener('error', () => reject(new Error('WebSocket failed')))
  })
}

/**
 * Connect to the game server. Tries WebTransport first, falls back to WebSocket.
 * Runs in the background — does not block rendering.
 */
export async function connect(): Promise<GameTransport> {
  // Try WebTransport first (lower latency, datagram support)
  const wt = await tryWebTransport()
  if (wt) return wt

  // Fall back to WebSocket
  return connectWebSocket()
}
