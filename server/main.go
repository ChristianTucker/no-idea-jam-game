package main

import (
	"crypto/tls"
	"fmt"
	"log"
	"net/http"

	"github.com/ctucker/vibejam/server/game"
	"github.com/ctucker/vibejam/server/transport"
	"github.com/quic-go/quic-go/http3"
	"github.com/quic-go/webtransport-go"
)

func main() {
	// Generate self-signed cert for dev WebTransport
	certInfo, err := transport.GenerateSelfSignedCert()
	if err != nil {
		log.Fatalf("failed to generate cert: %v", err)
	}
	log.Printf("cert hash: %s", certInfo.CertHash)

	// Initialize ECS world
	world := game.NewWorld()
	_ = world // will be used when we add game logic

	hub := transport.NewHub()

	// --- HTTP server (WebSocket + API) on :8080 ---
	httpMux := http.NewServeMux()

	httpMux.HandleFunc("GET /api/health", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		fmt.Fprintf(w, `{"status":"ok","connections":%d}`, hub.Count())
	})

	httpMux.HandleFunc("GET /api/cert-hash", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Access-Control-Allow-Origin", "*")
		fmt.Fprintf(w, `{"hash":"%s"}`, certInfo.CertHash)
	})

	httpMux.HandleFunc("GET /ws", func(w http.ResponseWriter, r *http.Request) {
		id := hub.NextID()
		conn, err := transport.AcceptWebSocket(w, r, id)
		if err != nil {
			log.Printf("websocket accept failed: %v", err)
			return
		}
		hub.Register(conn)
		defer func() {
			conn.Close()
			hub.Unregister(conn)
		}()

		// Read loop — keeps connection alive
		for {
			_, err := conn.ReadMessage()
			if err != nil {
				return
			}
		}
	})

	// --- WebTransport server on :8443 ---
	wtMux := http.NewServeMux()

	wtServer := &webtransport.Server{
		H3: &http3.Server{
			Addr: ":8443",
			TLSConfig: &tls.Config{
				Certificates: []tls.Certificate{certInfo.TLSCert},
			},
			Handler: wtMux,
		},
		CheckOrigin: func(r *http.Request) bool {
			return true // allow all origins in dev
		},
	}

	wtMux.HandleFunc("/wt", func(w http.ResponseWriter, r *http.Request) {
		session, err := wtServer.Upgrade(w, r)
		if err != nil {
			log.Printf("webtransport upgrade failed: %v", err)
			return
		}

		id := hub.NextID()
		conn, err := transport.NewWTConn(session, id)
		if err != nil {
			log.Printf("webtransport stream failed: %v", err)
			session.CloseWithError(1, "stream error")
			return
		}
		hub.Register(conn)
		defer func() {
			conn.Close()
			hub.Unregister(conn)
		}()

		// Read loop
		for {
			_, err := conn.ReadMessage()
			if err != nil {
				return
			}
		}
	})

	// Start HTTP server (WebSocket + API)
	go func() {
		log.Printf("HTTP/WebSocket server listening on :8080")
		if err := http.ListenAndServe(":8080", httpMux); err != nil {
			log.Fatalf("http server: %v", err)
		}
	}()

	// Start WebTransport server (blocking)
	log.Printf("WebTransport server listening on :8443")
	if err := wtServer.ListenAndServe(); err != nil {
		log.Fatalf("webtransport server: %v", err)
	}
}
