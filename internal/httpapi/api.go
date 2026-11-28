package httpapi

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strings"
	"time"
)

type API struct {
	db       *sql.DB
	adminKey string
}

type SenderInput struct {
	Sender string `json:"sender"`
	Reason string `json:"reason"`
}

type Sender struct {
	Address   string    `json:"address"`
	Reason    string    `json:"reason"`
	CreatedAt time.Time `json:"created_at"`
}

func New(db *sql.DB, adminKey string) http.Handler {
	a := &API{db: db, adminKey: adminKey}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", a.health)
	mux.HandleFunc("GET /v1/blocklist", a.listBlocklist)
	mux.HandleFunc("GET /v1/rules", a.rules)
	mux.HandleFunc("POST /v1/reports", a.createReport)
	mux.HandleFunc("GET /v1/admin/reports", a.admin(a.listReports))
	mux.HandleFunc("POST /v1/admin/blocklist", a.admin(a.addToBlocklist))
	mux.HandleFunc("DELETE /v1/admin/blocklist/{sender}", a.admin(a.removeFromBlocklist))
	mux.HandleFunc("POST /v1/admin/protected-senders", a.admin(a.addProtectedSender))
	mux.HandleFunc("DELETE /v1/admin/protected-senders/{sender}", a.admin(a.removeProtectedSender))
	return mux
}

func (a *API) health(w http.ResponseWriter, r *http.Request) {
	if err := a.db.PingContext(r.Context()); err != nil {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "database unavailable"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (a *API) listBlocklist(w http.ResponseWriter, r *http.Request) {
	a.listSenders(w, r, `SELECT sender, reason, created_at FROM blocklist WHERE sender NOT IN (SELECT sender FROM protected_senders) ORDER BY sender`)
}

// rules returns ad senders and protected senders separately. Protected senders
// are excluded from blocked_senders, so clients can never block them by mistake.
func (a *API) rules(w http.ResponseWriter, r *http.Request) {
	blocked, err := a.querySenders(r, `SELECT sender, reason, created_at FROM blocklist WHERE sender NOT IN (SELECT sender FROM protected_senders) ORDER BY sender`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	protected, err := a.querySenders(r, `SELECT sender, reason, created_at FROM protected_senders ORDER BY sender`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"blocked_senders":   blocked,
		"protected_senders": protected,
	})
}

func (a *API) listReports(w http.ResponseWriter, r *http.Request) {
	a.listSenders(w, r, `SELECT sender, reason, created_at FROM sender_reports ORDER BY created_at DESC LIMIT 500`)
}

func (a *API) listSenders(w http.ResponseWriter, r *http.Request, query string) {
	items, err := a.querySenders(r, query)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (a *API) querySenders(r *http.Request, query string) ([]Sender, error) {
	rows, err := a.db.QueryContext(r.Context(), query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	items := make([]Sender, 0)
	for rows.Next() {
		var item Sender
		if err := rows.Scan(&item.Address, &item.Reason, &item.CreatedAt); err != nil {
			return nil, err
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return items, nil
}

func (a *API) createReport(w http.ResponseWriter, r *http.Request) {
	input, ok := decodeInput(w, r)
	if !ok {
		return
	}
	result, err := a.db.ExecContext(r.Context(), `INSERT INTO sender_reports (sender, reason) VALUES (?, ?)`, input.Sender, input.Reason)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	id, _ := result.LastInsertId()
	writeJSON(w, http.StatusCreated, map[string]any{"id": id, "sender": input.Sender})
}

func (a *API) addToBlocklist(w http.ResponseWriter, r *http.Request) {
	input, ok := decodeInput(w, r)
	if !ok {
		return
	}
	_, err := a.db.ExecContext(r.Context(), `INSERT INTO blocklist (sender, reason) VALUES (?, ?) ON DUPLICATE KEY UPDATE reason = VALUES(reason)`, input.Sender, input.Reason)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *API) removeFromBlocklist(w http.ResponseWriter, r *http.Request) {
	sender := strings.TrimSpace(r.PathValue("sender"))
	if sender == "" || len(sender) > 64 {
		writeError(w, http.StatusBadRequest, "invalid sender")
		return
	}
	if _, err := a.db.ExecContext(r.Context(), `DELETE FROM blocklist WHERE sender = ?`, sender); err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *API) addProtectedSender(w http.ResponseWriter, r *http.Request) {
	input, ok := decodeInput(w, r)
	if !ok {
		return
	}
	_, err := a.db.ExecContext(r.Context(), `INSERT INTO protected_senders (sender, reason) VALUES (?, ?) ON DUPLICATE KEY UPDATE reason = VALUES(reason)`, input.Sender, input.Reason)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *API) removeProtectedSender(w http.ResponseWriter, r *http.Request) {
	sender := strings.TrimSpace(r.PathValue("sender"))
	if sender == "" || len(sender) > 64 {
		writeError(w, http.StatusBadRequest, "invalid sender")
		return
	}
	if _, err := a.db.ExecContext(r.Context(), `DELETE FROM protected_senders WHERE sender = ?`, sender); err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (a *API) admin(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer "+a.adminKey {
			writeError(w, http.StatusUnauthorized, "unauthorized")
			return
		}
		next(w, r)
	}
}

func decodeInput(w http.ResponseWriter, r *http.Request) (SenderInput, bool) {
	var input SenderInput
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1<<20)).Decode(&input); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON")
		return input, false
	}
	input.Sender = strings.TrimSpace(input.Sender)
	input.Reason = strings.TrimSpace(input.Reason)
	if input.Sender == "" || len(input.Sender) > 64 || len(input.Reason) > 500 {
		writeError(w, http.StatusBadRequest, "invalid sender or reason")
		return input, false
	}
	return input, true
}

func writeJSON(w http.ResponseWriter, status int, value any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(value)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, map[string]string{"error": message})
}
