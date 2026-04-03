package transport

import (
	"log"
	"sync"
	"sync/atomic"
)

// Conn represents a connected client regardless of transport.
type Conn interface {
	// ReadMessage reads the next complete message.
	// The returned slice may be reused on the next call.
	ReadMessage() ([]byte, error)

	// WriteMessage sends a binary message.
	WriteMessage(data []byte) error

	// Close closes the connection.
	Close() error

	// ID returns the unique connection identifier.
	ID() uint64

	// Transport returns "webtransport" or "websocket".
	Transport() string
}

// BufPool recycles byte buffers to minimize allocations.
var BufPool = sync.Pool{
	New: func() any {
		buf := make([]byte, 4096)
		return &buf
	},
}

// GetBuf gets a buffer from the pool.
func GetBuf() *[]byte {
	return BufPool.Get().(*[]byte)
}

// PutBuf returns a buffer to the pool.
func PutBuf(buf *[]byte) {
	BufPool.Put(buf)
}

// Hub tracks all active connections.
type Hub struct {
	mu     sync.RWMutex
	conns  map[uint64]Conn
	nextID atomic.Uint64
}

// NewHub creates a new connection hub.
func NewHub() *Hub {
	return &Hub{
		conns: make(map[uint64]Conn),
	}
}

// NextID returns the next unique connection ID.
func (h *Hub) NextID() uint64 {
	return h.nextID.Add(1)
}

// Register adds a connection to the hub.
func (h *Hub) Register(c Conn) {
	h.mu.Lock()
	h.conns[c.ID()] = c
	h.mu.Unlock()
	log.Printf("client connected id=%d transport=%s", c.ID(), c.Transport())
}

// Unregister removes a connection from the hub.
func (h *Hub) Unregister(c Conn) {
	h.mu.Lock()
	delete(h.conns, c.ID())
	h.mu.Unlock()
	log.Printf("client disconnected id=%d transport=%s", c.ID(), c.Transport())
}

// Count returns the number of active connections.
func (h *Hub) Count() int {
	h.mu.RLock()
	n := len(h.conns)
	h.mu.RUnlock()
	return n
}
