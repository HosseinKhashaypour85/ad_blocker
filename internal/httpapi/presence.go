package httpapi

import (
	"bufio"
	"crypto/sha1"
	"encoding/base64"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"io"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

const websocketGUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"

type PresenceHub struct {
	mu      sync.Mutex
	clients map[*presenceClient]struct{}
}

type presenceClient struct {
	conn net.Conn
	rw   *bufio.ReadWriter
	mu   sync.Mutex
	done chan struct{}
	once sync.Once
}

// NewPresenceHub serves a WebSocket that broadcasts the number of active
// connected clients as {"active_users": n}.
func NewPresenceHub() *PresenceHub {
	return &PresenceHub{clients: make(map[*presenceClient]struct{})}
}

func (h *PresenceHub) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	key := strings.TrimSpace(r.Header.Get("Sec-WebSocket-Key"))
	decodedKey, err := base64.StdEncoding.DecodeString(key)
	if !headerHasToken(r.Header.Get("Upgrade"), "websocket") ||
		!headerHasToken(r.Header.Get("Connection"), "upgrade") ||
		err != nil || len(decodedKey) != 16 {
		http.Error(w, "invalid websocket handshake", http.StatusBadRequest)
		return
	}
	if r.Header.Get("Sec-WebSocket-Version") != "13" {
		w.Header().Set("Sec-WebSocket-Version", "13")
		http.Error(w, "unsupported websocket version", http.StatusUpgradeRequired)
		return
	}

	hijacker, ok := w.(http.Hijacker)
	if !ok {
		http.Error(w, "websocket upgrade unavailable", http.StatusInternalServerError)
		return
	}
	conn, rw, err := hijacker.Hijack()
	if err != nil {
		return
	}

	digest := sha1.Sum([]byte(key + websocketGUID))
	accept := base64.StdEncoding.EncodeToString(digest[:])
	if _, err := fmt.Fprintf(rw, "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: %s\r\n\r\n", accept); err != nil {
		_ = conn.Close()
		return
	}
	if err := rw.Flush(); err != nil {
		_ = conn.Close()
		return
	}

	client := &presenceClient{conn: conn, rw: rw, done: make(chan struct{})}
	h.add(client)
	go h.keepAlive(client)
	defer h.remove(client)

	for {
		opcode, payload, err := client.readFrame()
		if err != nil {
			return
		}
		switch opcode {
		case 0x8: // close
			_ = client.writeFrame(0x8, payload)
			return
		case 0x9: // ping
			if err := client.writeFrame(0xA, payload); err != nil {
				return
			}
		case 0xA, 0x1, 0x2, 0x0: // pong, text, binary, continuation
			// Presence messages carry no client data.
		default:
			return
		}
	}
}

func (h *PresenceHub) add(client *presenceClient) {
	h.mu.Lock()
	h.clients[client] = struct{}{}
	h.mu.Unlock()
	h.broadcast()
}

func (h *PresenceHub) remove(client *presenceClient) {
	h.mu.Lock()
	_, existed := h.clients[client]
	delete(h.clients, client)
	h.mu.Unlock()
	client.once.Do(func() { close(client.done) })
	_ = client.conn.Close()
	if existed {
		h.broadcast()
	}
}

func (h *PresenceHub) broadcast() {
	h.mu.Lock()
	count := len(h.clients)
	clients := make([]*presenceClient, 0, count)
	for client := range h.clients {
		clients = append(clients, client)
	}
	h.mu.Unlock()

	message, _ := json.Marshal(map[string]int{"active_users": count})
	for _, client := range clients {
		if err := client.writeFrame(0x1, message); err != nil {
			go h.remove(client)
		}
	}
}

func (h *PresenceHub) keepAlive(client *presenceClient) {
	ticker := time.NewTicker(25 * time.Second)
	defer ticker.Stop()
	for {
		select {
		case <-client.done:
			return
		case <-ticker.C:
			if err := client.writeFrame(0x9, nil); err != nil {
				h.remove(client)
				return
			}
		}
	}
}

func (client *presenceClient) readFrame() (byte, []byte, error) {
	_ = client.conn.SetReadDeadline(time.Now().Add(70 * time.Second))
	var header [2]byte
	if _, err := io.ReadFull(client.rw, header[:]); err != nil {
		return 0, nil, err
	}
	if header[0]&0x70 != 0 {
		return 0, nil, fmt.Errorf("websocket extensions are unsupported")
	}
	fin := header[0]&0x80 != 0
	opcode := header[0] & 0x0f
	masked := header[1]&0x80 != 0
	length := uint64(header[1] & 0x7f)
	if !masked {
		return 0, nil, fmt.Errorf("client websocket frames must be masked")
	}
	switch length {
	case 126:
		var extended [2]byte
		if _, err := io.ReadFull(client.rw, extended[:]); err != nil {
			return 0, nil, err
		}
		length = uint64(binary.BigEndian.Uint16(extended[:]))
	case 127:
		var extended [8]byte
		if _, err := io.ReadFull(client.rw, extended[:]); err != nil {
			return 0, nil, err
		}
		length = binary.BigEndian.Uint64(extended[:])
		if length>>63 != 0 {
			return 0, nil, fmt.Errorf("invalid websocket frame length")
		}
	}
	if length > 64*1024 {
		return 0, nil, fmt.Errorf("websocket frame too large")
	}
	control := opcode >= 0x8
	if control && (!fin || length > 125) {
		return 0, nil, fmt.Errorf("invalid websocket control frame")
	}
	var mask [4]byte
	if _, err := io.ReadFull(client.rw, mask[:]); err != nil {
		return 0, nil, err
	}
	payload := make([]byte, int(length))
	if _, err := io.ReadFull(client.rw, payload); err != nil {
		return 0, nil, err
	}
	for i := range payload {
		payload[i] ^= mask[i%4]
	}
	return opcode, payload, nil
}

func (client *presenceClient) writeFrame(opcode byte, payload []byte) error {
	client.mu.Lock()
	defer client.mu.Unlock()

	_ = client.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
	header := []byte{0x80 | opcode}
	switch length := len(payload); {
	case length < 126:
		header = append(header, byte(length))
	case length <= 0xffff:
		header = append(header, 126, byte(length>>8), byte(length))
	default:
		header = append(header, 127, 0, 0, 0, 0, byte(uint64(length)>>24), byte(uint64(length)>>16), byte(uint64(length)>>8), byte(length))
	}
	if _, err := client.rw.Write(header); err != nil {
		return err
	}
	if _, err := client.rw.Write(payload); err != nil {
		return err
	}
	return client.rw.Flush()
}

func headerHasToken(header, token string) bool {
	for _, value := range strings.Split(header, ",") {
		if strings.EqualFold(strings.TrimSpace(value), token) {
			return true
		}
	}
	return false
}
