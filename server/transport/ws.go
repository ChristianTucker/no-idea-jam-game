package transport

import (
	"context"
	"net/http"

	"github.com/coder/websocket"
)

// WSConn wraps a coder/websocket connection.
type WSConn struct {
	conn *websocket.Conn
	id   uint64
	ctx  context.Context
}

// AcceptWebSocket upgrades an HTTP request to a WebSocket connection.
func AcceptWebSocket(w http.ResponseWriter, r *http.Request, id uint64) (*WSConn, error) {
	conn, err := websocket.Accept(w, r, &websocket.AcceptOptions{
		// Allow all origins in dev. Tighten for production.
		InsecureSkipVerify: true,
	})
	if err != nil {
		return nil, err
	}
	return &WSConn{conn: conn, id: id, ctx: r.Context()}, nil
}

func (c *WSConn) ReadMessage() ([]byte, error) {
	_, data, err := c.conn.Read(c.ctx)
	return data, err
}

func (c *WSConn) WriteMessage(data []byte) error {
	return c.conn.Write(c.ctx, websocket.MessageBinary, data)
}

func (c *WSConn) Close() error {
	return c.conn.Close(websocket.StatusNormalClosure, "")
}

func (c *WSConn) ID() uint64        { return c.id }
func (c *WSConn) Transport() string  { return "websocket" }
