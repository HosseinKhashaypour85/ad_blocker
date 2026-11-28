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
- 📋 Public blocklist endpoint
- 📩 Sender report submission
- 🔐 Protected admin endpoints
- 🧾 Admin report review
- 🚫 Add, update, and remove blocklist entries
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

Returns blocked senders, ordered by sender address.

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

## 💡 Example requests

**Get the blocklist**

```bash
curl http://localhost:8080/v1/blocklist
```

**Submit a report**

```bash
curl -X POST http://localhost:8080/v1/reports \
  -H 'Content-Type: application/json' \
  -d '{"sender":"sender@example.com","reason":"Unwanted messages"}'
```

**Add a sender to the blocklist**

```bash
curl -X POST http://localhost:8080/v1/admin/blocklist \
  -H "Authorization: Bearer $ADMIN_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"sender":"sender@example.com","reason":"Repeated unwanted messages"}'
```

## 🗂️ Project layout

```text
cmd/api/             🚀 Application entry point
internal/config/     ⚙️ Environment configuration
internal/httpapi/    🌐 HTTP routes and handlers
internal/storage/    🗄️ MySQL connection and schema initialization
assets/logo.svg      🎨 Project logo
```

## 💝 Donate

If this project is useful to you, you can support its development:

| Wallet | Address |
| --- | --- |
| 💎 Wallet 1 | `UQDbJtbAYjfuf9v4_SM9KP0nvJIytu83O4tgR9ON8Iqj4obC` |
| 💰 Wallet 2 | `TSJ5Bf4aBLLFqiyY7mzZYe8wikRYdjCdED` |

## 🔒 Security

Keep `ADMIN_API_KEY` and database credentials private. Do not commit real secrets to the repository. Use HTTPS when exposing the API beyond a trusted local network.
