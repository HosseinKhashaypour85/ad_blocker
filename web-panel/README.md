# Admin Web Panel

Next.js admin interface for the Ad Blocker Go API.

## Run locally

The root `.env` contains the Go API's local configuration. The Go API and Next.js panel share the same admin key and TOTP seed. The panel reads its server-only values from `web-panel/.env.local` (do not prefix them with `NEXT_PUBLIC_`):

```dotenv
BACKEND_API_URL=http://localhost:8080
ADMIN_API_KEY=your-admin-api-key
ADMIN_TOTP_SECRET=your-base32-totp-secret
```

Use the same `ADMIN_API_KEY` and `ADMIN_TOTP_SECRET` values as in the root `.env`. Replace the example MySQL credentials in `DATABASE_URL` before starting the Go API. Start the API and panel, then open `http://localhost:3000/login`.

On the login page, enter the admin key and choose **Set up Google Authenticator**. In Google Authenticator, select **Enter a setup key**, use account name `admin`, and paste the displayed setup key. Then enter the current six-digit authenticator code along with the admin key to sign in. The setup key is only returned after the server validates the admin key; keep it private.

```bash
npm install
npm run dev
```

The panel validates both factors and the API key with the Go backend before issuing a short-lived, HttpOnly session cookie. Browser requests go through the Next.js API routes; credentials are not placed in client JavaScript or committed to Git.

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
| `POST /api/auth/login` | Validates the admin key and TOTP code, then checks `GET /v1/admin/reports` |
| `POST /api/auth/totp-setup` | Returns a manual Google Authenticator setup key after validating the admin key |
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
