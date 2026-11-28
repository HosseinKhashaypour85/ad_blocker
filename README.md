<p align="center">
  <img src="assets/logo.svg" width="180" alt="Ad Blocker logo">
</p>

# 🛡️ Ad Blocker API

**A lightweight Go API for reporting unwanted senders and maintaining a shared blocklist.**

Built with Go and MySQL, with bearer token protection for administrative endpoints.

![Go](https://img.shields.io/badge/Go-1.27+-00ADD8?logo=go&logoColor=white)
![Database](https://img.shields.io/badge/Database-MySQL-4479A1?logo=mysql&logoColor=white)

---

## ✨ Features

- 🩺 Public health check
- 📋 Public blocklist and SMS safety rules
- 📩 Sender report submission
- 🔐 Protected admin endpoints
- 🧾 Admin report review
- 🚫 Add, update, and remove blocklist entries
- 🛡️ Maintain protected sender rules for OTPs and important notices
- 🛑 Graceful shutdown on interrupt or termination

## 📦 Requirements

- Go 1.27.3 or newer
- MySQL

## ⚙️ Configuration

Set these environment variables before starting the API:

| Variable | Required | Description |
| --- | :---: | --- |
| `DATABASE_URL` | ✅ | MySQL connection string accepted by the Go MySQL driver |
| `ADMIN_API_KEY` | ✅ | Secret token used to authorize admin endpoints |

The server listens on **port 8080**. On startup, it checks the database connection and creates the required tables if they do not exist.

### ▶️ Run locally

**PowerShell**

```powershell
$env:DATABASE_URL = "user:password@tcp(localhost:3306)/adblocker?parseTime=true"
$env:ADMIN_API_KEY = "replace-with-a-long-random-secret"
go run ./cmd/api
```

**Bash**

```bash
export DATABASE_URL='user:password@tcp(localhost:3306)/adblocker?parseTime=true'
export ADMIN_API_KEY='replace-with-a-long-random-secret'
go run ./cmd/api
```

## 🌐 API

### 🩺 Health check

```http
GET /healthz
```

Returns `200 OK` when the database is available.

### 📋 Get the blocklist

```http
GET /v1/blocklist
```

Returns blocked senders, excluding any sender present in the protected sender list.

### 🛡️ Get app rules

```http
GET /v1/rules
```

The Android app can fetch this response to apply rules locally:

```json
{
  "blocked_senders": [
    {
      "address": "AD-SENDER",
      "reason": "Unwanted advertising",
      "created_at": "2026-01-01T00:00:00Z"
    }
  ],
  "protected_senders": [
    {
      "address": "OTP-SENDER",
      "reason": "Verification codes"
    }
  ]
}
```

A protected sender is omitted from `blocked_senders`, even if it is also present in the blocklist. The app should apply protected rules before any local blocking decision. This API stores sender rules only; it does not receive SMS message bodies.

### 📩 Submit a sender report

```http
POST /v1/reports
Content-Type: application/json
```

```json
{
  "sender": "sender@example.com",
  "reason": "Unwanted messages"
}
```

The sender is required and limited to 64 characters. The reason is optional and limited to 500 characters.

### 🔐 List recent reports

```http
GET /v1/admin/reports
Authorization: Bearer <ADMIN_API_KEY>
```

Returns up to 500 recent reports.

### 🚫 Add or update a blocklist entry

```http
POST /v1/admin/blocklist
Authorization: Bearer <ADMIN_API_KEY>
Content-Type: application/json
```

```json
{
  "sender": "sender@example.com",
  "reason": "Repeated unwanted messages"
}
```

If the sender is already on the blocklist, its reason is updated.

### 🗑️ Remove a blocklist entry

```http
DELETE /v1/admin/blocklist/{sender}
Authorization: Bearer <ADMIN_API_KEY>
```

### ✅ Add or update a protected sender

Use for trusted OTP, banking, government, or other important notification senders:

```http
POST /v1/admin/protected-senders
Authorization: Bearer <ADMIN_API_KEY>
Content-Type: application/json
```

```json
{
  "sender": "IMPORTANT-SENDER",
  "reason": "Bank verification codes"
}
```

### 🧹 Remove a protected sender

```http
DELETE /v1/admin/protected-senders/{sender}
Authorization: Bearer <ADMIN_API_KEY>
```

## 💡 Example requests

**Get rules for the Android app**

```bash
curl http://localhost:8080/v1/rules
```

**Submit a report**

```bash
curl -X POST http://localhost:8080/v1/reports \
  -H 'Content-Type: application/json' \
  -d '{"sender":"sender@example.com","reason":"Unwanted messages"}'
```

**Add an advertising sender**

```bash
curl -X POST http://localhost:8080/v1/admin/blocklist \
  -H "Authorization: Bearer $ADMIN_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"sender":"AD-SENDER","reason":"Unwanted advertising"}'
```

**Protect an OTP sender**

```bash
curl -X POST http://localhost:8080/v1/admin/protected-senders \
  -H "Authorization: Bearer $ADMIN_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"sender":"OTP-SENDER","reason":"Verification codes"}'
```

## 🗂️ Project layout

```text
cmd/api/             🚀 Application entry point
internal/config/     ⚙️ Environment configuration
internal/httpapi/    🌐 HTTP routes and handlers
internal/storage/    🗄️ MySQL connection and schema initialization
assets/logo.svg      🎨 Project logo
```


## 🖥️ Admin web panel

The Next.js admin panel lives in [`web-panel/`](web-panel/README.md) and uses same-origin API routes as a secure proxy to the Go API.

Configure these **server-only** values in `web-panel/.env.local`:

```env
BACKEND_API_URL=http://localhost:8080
ADMIN_API_KEY=replace-with-the-same-long-random-secret
ADMIN_TOTP_SECRET=your-base32-totp-secret
```

Run the panel:

```bash
cd web-panel
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Enter the admin API key, select **Set up Google Authenticator**, and add the displayed key using Google Authenticator's **Enter a setup key** flow. Then sign in with the current six-digit code. Both factors are verified server-side before issuing an HttpOnly session cookie. Keep the TOTP setup key private.

### Admin API endpoints

All `/v1/admin/*` endpoints require `Authorization: Bearer <ADMIN_API_KEY>` when called directly. The web panel forwards requests through its authenticated `/api/admin/*` same-origin proxy.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/v1/admin/summary` | Live totals for reports, blocked and protected senders |
| `GET` | `/v1/admin/reports` | List reports; optional `?status=new` |
| `PATCH` | `/v1/admin/reports/{id}` | Update report status: `reviewing`, `blocked`, or `rejected` |
| `GET` | `/v1/admin/audit` | List audit events |
| `GET` / `PUT` | `/v1/admin/settings` | Read or persist admin settings |
| `POST` / `DELETE` | `/v1/admin/blocklist` | Add/update a blocked sender or remove one by address |
| `POST` / `DELETE` | `/v1/admin/protected-senders` | Add/update or remove a protected sender |
| `GET` | `/v1/rules` | Get public blocked and protected sender rules |

When a report is marked blocked, the backend adds its sender to the blocklist and records the review in the audit log. Protected senders are excluded from the public blocked rules. The backend stores sender addresses and report reasons, not SMS message bodies.

See [web-panel/README.md](web-panel/README.md) for panel configuration and details.

## 💝 Donate

If this project is useful to you, you can support its development:

| Wallet | Address |
| --- | --- |
| 💎 Wallet 1 | `UQDbJtbAYjfuf9v4_SM9KP0nvJIytu83O4tgR9ON8Iqj4obC` |
| 💰 Wallet 2 | `TSJ5Bf4aBLLFqiyY7mzZYe8wikRYdjCdED` |

## 🔒 Security

Keep `ADMIN_API_KEY` and database credentials private. Do not commit real secrets to the repository. Use HTTPS when exposing the API beyond a trusted local network.
