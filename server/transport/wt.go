package transport

import (
	"encoding/binary"
	"fmt"
	"io"

	"github.com/quic-go/webtransport-go"
)

// WTConn wraps a WebTransport session with a bidirectional stream.
// Messages are length-prefixed: [2 bytes uint16 BE length][payload].
type WTConn struct {
	session *webtransport.Session
	stream  *webtransport.Stream
	id      uint64
}

// NewWTConn creates a WTConn from a WebTransport session.
// It accepts the first incoming bidirectional stream from the client.
func NewWTConn(session *webtransport.Session, id uint64) (*WTConn, error) {
	stream, err := session.AcceptStream(session.Context())
	if err != nil {
		return nil, fmt.Errorf("accept stream: %w", err)
	}
	return &WTConn{session: session, stream: stream, id: id}, nil
}

func (c *WTConn) ReadMessage() ([]byte, error) {
	// Read 2-byte length prefix
	var lenBuf [2]byte
	if _, err := io.ReadFull(c.stream, lenBuf[:]); err != nil {
		return nil, err
	}
	msgLen := binary.BigEndian.Uint16(lenBuf[:])

	// Read payload into pooled buffer
	bufp := GetBuf()
	buf := *bufp
	if int(msgLen) > len(buf) {
		// Message too large for pool buffer — allocate (rare)
		PutBuf(bufp)
		buf = make([]byte, msgLen)
	} else {
		buf = buf[:msgLen]
		// Note: caller must process immediately — buffer is reused
		defer PutBuf(bufp)
	}

	if _, err := io.ReadFull(c.stream, buf); err != nil {
		return nil, err
	}
	return buf, nil
}

func (c *WTConn) WriteMessage(data []byte) error {
	if len(data) > 65535 {
		return fmt.Errorf("message too large: %d bytes", len(data))
	}
	var lenBuf [2]byte
	binary.BigEndian.PutUint16(lenBuf[:], uint16(len(data)))

	if _, err := c.stream.Write(lenBuf[:]); err != nil {
		return err
	}
	_, err := c.stream.Write(data)
	return err
}

func (c *WTConn) Close() error {
	c.stream.Close()
	return c.session.CloseWithError(0, "")
}

func (c *WTConn) ID() uint64        { return c.id }
func (c *WTConn) Transport() string  { return "webtransport" }
