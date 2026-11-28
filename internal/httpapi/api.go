package httpapi

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strconv"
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

type AdminReport struct {
	ID        int64     `json:"id"`
	Sender    string    `json:"sender"`
	Reason    string    `json:"reason"`
	CreatedAt time.Time `json:"created_at"`
	Status    string    `json:"status"`
}

type AuditEvent struct {
	ID        int64     `json:"id"`
	Action    string    `json:"action"`
	Target    string    `json:"target"`
	Details   string    `json:"details"`
	CreatedAt time.Time `json:"created_at"`
}

type AdminSummary struct {
	TotalReports     int64 `json:"total_reports"`
	NewReports       int64 `json:"new_reports"`
	BlockedSenders   int64 `json:"blocked_senders"`
	ProtectedSenders int64 `json:"protected_senders"`
}

func New(db *sql.DB, adminKey string) http.Handler {
	a := &API{db: db, adminKey: adminKey}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", a.health)
	mux.HandleFunc("GET /v1/blocklist", a.listBlocklist)
	mux.HandleFunc("GET /v1/rules", a.rules)
	mux.HandleFunc("POST /v1/reports", a.createReport)
	mux.HandleFunc("GET /v1/admin/reports", a.admin(a.listReports))
	mux.HandleFunc("PATCH /v1/admin/reports/{id}", a.admin(a.reviewReport))
	mux.HandleFunc("GET /v1/admin/audit", a.admin(a.listAudit))
	mux.HandleFunc("GET /v1/admin/summary", a.admin(a.summary))
	mux.HandleFunc("GET /v1/admin/settings", a.admin(a.getSettings))
	mux.HandleFunc("PUT /v1/admin/settings", a.admin(a.saveSettings))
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

// rules returns ad senders and protected senders separately. Clients must give
// protected senders precedence, even if a sender appears in both lists.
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
	rows, err := a.db.QueryContext(r.Context(), `
		SELECT reports.id, reports.sender, reports.reason, reports.created_at,
		       COALESCE(reviews.status, 'new')
		FROM sender_reports AS reports
		LEFT JOIN report_reviews AS reviews ON reviews.report_id = reports.id
		ORDER BY reports.created_at DESC LIMIT 500`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	defer rows.Close()
	items := make([]AdminReport, 0)
	for rows.Next() {
		var item AdminReport
		if err := rows.Scan(&item.ID, &item.Sender, &item.Reason, &item.CreatedAt, &item.Status); err != nil {
			writeError(w, http.StatusInternalServerError, "failed to read database result")
			return
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to read database result")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (a *API) reviewReport(w http.ResponseWriter, r *http.Request) {
	reportID, err := strconv.ParseInt(strings.TrimSpace(r.PathValue("id")), 10, 64)
	if err != nil || reportID < 1 {
		writeError(w, http.StatusBadRequest, "invalid report id")
		return
	}
	var input struct {
		Status string `json:"status"`
	}
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 1024)).Decode(&input); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON")
		return
	}
	if input.Status != "new" && input.Status != "reviewing" && input.Status != "blocked" && input.Status != "rejected" {
		writeError(w, http.StatusBadRequest, "invalid report status")
		return
	}

	tx, err := a.db.BeginTx(r.Context(), nil)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	defer tx.Rollback()
	var sender, reason string
	if err := tx.QueryRowContext(r.Context(), `SELECT sender, reason FROM sender_reports WHERE id = ?`, reportID).Scan(&sender, &reason); err != nil {
		if err == sql.ErrNoRows {
			writeError(w, http.StatusNotFound, "report not found")
		} else {
			writeError(w, http.StatusInternalServerError, "database error")
		}
		return
	}
	if _, err := tx.ExecContext(r.Context(), `INSERT INTO report_reviews (report_id, status) VALUES (?, ?) ON DUPLICATE KEY UPDATE status = VALUES(status)`, reportID, input.Status); err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	if input.Status == "blocked" {
		if _, err := tx.ExecContext(r.Context(), `INSERT INTO blocklist (sender, reason) VALUES (?, ?) ON DUPLICATE KEY UPDATE reason = VALUES(reason)`, sender, reason); err != nil {
			writeError(w, http.StatusInternalServerError, "database error")
			return
		}
	}
	if _, err := tx.ExecContext(r.Context(), `INSERT INTO audit_logs (action, target, details) VALUES (?, ?, ?)`, input.Status, sender, "Report #"+strconv.FormatInt(reportID, 10)+" reviewed"); err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	if err := tx.Commit(); err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"id": reportID, "sender": sender, "status": input.Status})
}

func (a *API) listAudit(w http.ResponseWriter, r *http.Request) {
	rows, err := a.db.QueryContext(r.Context(), `SELECT id, action, target, details, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 500`)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	defer rows.Close()
	items := make([]AuditEvent, 0)
	for rows.Next() {
		var item AuditEvent
		if err := rows.Scan(&item.ID, &item.Action, &item.Target, &item.Details, &item.CreatedAt); err != nil {
			writeError(w, http.StatusInternalServerError, "failed to read database result")
			return
		}
		items = append(items, item)
	}
	if err := rows.Err(); err != nil {
		writeError(w, http.StatusInternalServerError, "failed to read database result")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (a *API) summary(w http.ResponseWriter, r *http.Request) {
	var summary AdminSummary
	err := a.db.QueryRowContext(r.Context(), `
		SELECT
			(SELECT COUNT(*) FROM sender_reports),
			(SELECT COUNT(*) FROM sender_reports AS reports
			 LEFT JOIN report_reviews AS reviews ON reviews.report_id = reports.id
			 WHERE COALESCE(reviews.status, 'new') = 'new'),
			(SELECT COUNT(*) FROM blocklist AS blocked
			 WHERE NOT EXISTS (SELECT 1 FROM protected_senders AS safe WHERE safe.sender = blocked.sender)),
			(SELECT COUNT(*) FROM protected_senders)
	`).Scan(&summary.TotalReports, &summary.NewReports, &summary.BlockedSenders, &summary.ProtectedSenders)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	writeJSON(w, http.StatusOK, summary)
}

func (a *API) getSettings(w http.ResponseWriter, r *http.Request) {
	var settings []byte
	err := a.db.QueryRowContext(r.Context(), `SELECT settings FROM system_settings WHERE id = 1`).Scan(&settings)
	if err == sql.ErrNoRows {
		writeJSON(w, http.StatusOK, map[string]any{"settings": nil})
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	var value any
	if err := json.Unmarshal(settings, &value); err != nil {
		writeError(w, http.StatusInternalServerError, "invalid settings stored")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"settings": value})
}

func (a *API) saveSettings(w http.ResponseWriter, r *http.Request) {
	var settings map[string]json.RawMessage
	if err := json.NewDecoder(http.MaxBytesReader(w, r.Body, 16<<10)).Decode(&settings); err != nil || settings == nil {
		writeError(w, http.StatusBadRequest, "settings must be a JSON object")
		return
	}
	encoded, err := json.Marshal(settings)
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid settings")
		return
	}
	if _, err := a.db.ExecContext(r.Context(), `INSERT INTO system_settings (id, settings) VALUES (1, ?) ON DUPLICATE KEY UPDATE settings = VALUES(settings)`, string(encoded)); err != nil {
		writeError(w, http.StatusInternalServerError, "database error")
		return
	}
	a.recordAudit(r, "config", "system_settings", "Admin settings updated")
	w.WriteHeader(http.StatusNoContent)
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
	a.recordAudit(r, "report", input.Sender, "Sender report submitted")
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
	a.recordAudit(r, "block", input.Sender, "Sender added to blocklist")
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
	a.recordAudit(r, "unblock", sender, "Sender removed from blocklist")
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
	a.recordAudit(r, "protect", input.Sender, "Protected sender added or updated")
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
	a.recordAudit(r, "unprotect", sender, "Protected sender removed")
	w.WriteHeader(http.StatusNoContent)
}

func (a *API) recordAudit(r *http.Request, action, target, details string) {
	_, _ = a.db.ExecContext(r.Context(), `INSERT INTO audit_logs (action, target, details) VALUES (?, ?, ?)`, action, target, details)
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

