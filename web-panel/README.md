# Admin Web Panel

Next.js admin interface for the Ad Blocker Go API.

## Run locally

Create `web-panel/.env.local` with server-only values (do not prefix them with `NEXT_PUBLIC_`):

```dotenv
BACKEND_API_URL=http://localhost:8080
ADMIN_API_KEY=your-admin-api-key
```

Use the same `ADMIN_API_KEY` configured for the Go API. Then start the panel:

```bash
npm install
npm run dev
```

Open `http://localhost:3000/login` and enter the admin API key. The panel validates it with the backend and stores a short-lived, HttpOnly session cookie. Browser requests go through the Next.js API routes; the backend key is never included in client JavaScript.

## Connected admin features

- Dashboard review queue and block actions
- Reports list and persistent status changes
- Blocklist add and remove
- Protected sender rule management
- Persistent system settings
- Audit log
- Protected sender rules retrieval

The panel sends sender identifiers and report reasons only. It does not upload SMS message bodies.

## API routes

The browser calls same-origin routes under `/api`:

| Panel route | Go API route |
| --- | --- |
| `POST /api/auth/login` | Validates the key against `GET /v1/admin/reports` |
| `POST /api/auth/logout` | Clears the panel session cookie |
| `GET /api/admin/blocklist` | `GET /v1/blocklist` |
| `POST /api/admin/blocklist` | `POST /v1/admin/blocklist` |
| `DELETE /api/admin/blocklist/{sender}` | `DELETE /v1/admin/blocklist/{sender}` |
| `GET /api/admin/reports` | `GET /v1/admin/reports` |
| `PATCH /api/admin/reports/{id}` | `PATCH /v1/admin/reports/{id}` |
| `GET /api/admin/audit` | `GET /v1/admin/audit` |
| `GET /api/admin/summary` | `GET /v1/admin/summary` |
| `GET /api/admin/rules` | `GET /v1/rules` |
| `POST /api/admin/protected-senders` | `POST /v1/admin/protected-senders` |
| `DELETE /api/admin/protected-senders/{sender}` | `DELETE /v1/admin/protected-senders/{sender}` |
| `GET /api/admin/settings` | `GET /v1/admin/settings` |
| `PUT /api/admin/settings` | `PUT /v1/admin/settings` |

All `/api/admin/*` routes require a valid panel session.

