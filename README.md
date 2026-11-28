# Ad Blocker API

A small Go API for collecting sender reports and managing a shared blocklist. It uses MySQL for storage and protects administrative routes with a bearer token.

## Features

- Public health check
- Public blocklist endpoint
- Sender report submission
- Admin report review
- Admin blocklist management
- Graceful shutdown on interrupt or termination

## Requirements

- Go 1.27.3 or newer
- MySQL

## Configuration

Set these environment variables before starting the API:

| Variable | Required | Description |
| --- | --- | --- |
| `DATABASE_URL` | Yes | MySQL connection string accepted by the Go MySQL driver |
| `ADMIN_API_KEY` | Yes | Secret token used to authorize admin endpoints |

The server listens on port `8080`.

### Example

PowerShell:

```powershell
$env:DATABASE_URL = "user:password@tcp(localhost:3306)/adblocker?parseTime=true"
$env:ADMIN_API_KEY = "replace-with-a-long-random-secret"
go run ./cmd/api
```

Bash:

```bash
export DATABASE_URL='user:password@tcp(localhost:3306)/adblocker?parseTime=true'
export ADMIN_API_KEY='replace-with-a-long-random-secret'
go run ./cmd/api
```

On startup, the API checks the database connection and creates the required tables if they do not exist.

## API

### Health check

```http
GET /healthz
```

Returns `200 OK` when the database is available.

### Get the blocklist

```http
GET /v1/blocklist
```

Returns the blocked senders, ordered by sender address.

### Submit a sender report

```http
POST /v1/reports
Content-Type: application/json
```

Request body:

```json
{
  "sender": "sender@example.com",
  "reason": "Unwanted messages"
}
```

The sender is required and limited to 64 characters. The reason is optional and limited to 500 characters.

### List recent reports

```http
GET /v1/admin/reports
Authorization: Bearer <ADMIN_API_KEY>
```

Returns up to 500 recent reports.

### Add or update a blocklist entry

```http
POST /v1/admin/blocklist
Authorization: Bearer <ADMIN_API_KEY>
Content-Type: application/json
```

Request body:

```json
{
  "sender": "sender@example.com",
  "reason": "Repeated unwanted messages"
}
```

If the sender is already on the blocklist, its reason is updated.

### Remove a blocklist entry

```http
DELETE /v1/admin/blocklist/{sender}
Authorization: Bearer <ADMIN_API_KEY>
```

## Example requests

List the blocklist:

```bash
curl http://localhost:8080/v1/blocklist
```

Submit a report:

```bash
curl -X POST http://localhost:8080/v1/reports \
  -H 'Content-Type: application/json' \
  -d '{"sender":"sender@example.com","reason":"Unwanted messages"}'
```

Add a sender to the blocklist:

```bash
curl -X POST http://localhost:8080/v1/admin/blocklist \
  -H "Authorization: Bearer $ADMIN_API_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"sender":"sender@example.com","reason":"Repeated unwanted messages"}'
```

## Project layout

```text
cmd/api/             Application entry point
internal/config/     Environment configuration
internal/httpapi/    HTTP routes and handlers
internal/storage/    MySQL connection and schema initialization
```

## Donate

If this project is useful to you, you can support its development:

| Wallet | Address |
| --- | --- |
| Wallet 1 | `UQDbJtbAYjfuf9v4_SM9KP0nvJIytu83O4tgR9ON8Iqj4obC` |
| Wallet 2 | `TSJ5Bf4aBLLFqiyY7mzZYe8wikRYdjCdED` |

## Security

Keep `ADMIN_API_KEY` and database credentials private. Do not commit real secrets to the repository. Use HTTPS when exposing the API beyond a trusted local network.
