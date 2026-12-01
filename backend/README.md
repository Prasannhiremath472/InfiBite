# Hospitalia Backend

REST API for the Hospitalia **admin dashboard** and **customer table app** (both served by `../frontend`).

Node.js · Express · MySQL 8 · JWT (access) + rotating httpOnly refresh cookie · zod validation

## Structure

```
backend/
├── scripts/            migrate.js, seed.js
├── tests/              api.test.js (integration tests, node:test)
└── src/
    ├── app.js          Express app (helmet, CORS, logging, routes, error handling)
    ├── server.js       Startup + graceful shutdown
    ├── config/         env.js (validated env), database.js (pool + transactions)
    ├── routes/         URL -> middleware -> controller wiring
    ├── middleware/     auth, permissions, tenant scoping (loadVenue), validate, rate limits, errors
    ├── validators/     zod schemas (strict: unknown fields are rejected)
    ├── controllers/    thin HTTP adapters
    ├── services/       business logic (orders, loyalty, analytics, team, auth ...)
    ├── repositories/   all SQL (parameterised)
    ├── models/         DB row -> API shape mappers (same shapes the frontend types use)
    ├── constants/      role -> permission matrix
    ├── database/       migrator + migrations/*.sql + seed-data.json
    ├── jobs/           in-process housekeeping
    ├── utils/          ApiError, responses, pagination, security helpers
    └── logs/
```

## Setup

```bash
cp .env.example .env        # fill in DB_* and a strong JWT_SECRET
npm install
npm run migrate             # creates the schema (idempotent)
npm run seed -- --demo-events   # demo org + 30 days of analytics (prints the owner password once)
npm run dev                 # http://localhost:4000
npm test                    # integration tests (uses the separate `hospitalia_test` database)
```

`.env` is git-ignored. Never commit real credentials. The tests need a `hospitalia_test` database
(`CREATE DATABASE hospitalia_test CHARACTER SET utf8mb4;`) reachable with the same `DB_*` credentials.

Local MySQL 8 over loopback without TLS may need `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true`
(`caching_sha2_password`). Leave it `false` anywhere else.

## Conventions

* Base path `/api/v1`. Health: `GET /health`, `GET /ready`.
* Success: `{ success: true, message, data, pagination? }` · Error: `{ success: false, message, errorCode, errors? }`.
* Auth: `Authorization: Bearer <access token>` (15 min). The refresh token is an httpOnly cookie scoped to `/api/v1/auth`,
  rotated on every refresh; re-use of a rotated token revokes the whole session family.
* Multi-tenancy: organization → venue → resources. The organization always comes from the authenticated user,
  never from the request. Venues outside the caller's organization (or not assigned to a Manager/Staff) return **404**.
* Roles: `Owner > Admin > Manager > Staff` (see `src/constants/permissions.js`). Owner/Admin see all venues of their organization;
  Manager/Staff only assigned venues.
* IDs are UUID strings. Timestamps are ISO-8601 UTC.

## Endpoints

### Public (guest app, no auth, rate limited) — `/public/venues/:slug`
| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/` | Venue profile (Wi-Fi password only when Wi-Fi sharing is enabled) |
| GET | `/menu` | Venue + active categories + items in one call |
| POST | `/events` | Analytics beacon: `scan` (qr/nfc, plaqueCode), `menu_view`, `review_click` |
| POST | `/members` | Join loyalty programme (first stamp free; 409 if email already enrolled) |
| POST | `/feedback` | Anonymous feedback (released to staff after a 2–5 h delay) |
| POST | `/orders` | Place order — **prices come from the DB**; returns `accessToken` once |
| GET | `/orders/:orderNumber?token=` | Guest polls their own order status |
| POST | `/staff-calls` | Call a waiter (throttled per table) |

### Auth — `/auth`
`POST /login` · `POST /refresh` · `POST /logout` · `POST /accept-invite` · `GET|PATCH /me` · `POST /change-password`

### Admin (Bearer token)
| Resource | Endpoints |
| --- | --- |
| Venues | `GET|POST /venues` · `GET|PATCH|DELETE /venues/:venueId` (DELETE needs `?confirm=<slug>`) |
| Categories | `GET|POST /venues/:id/categories` · `PUT .../categories/order` · `PATCH|DELETE .../categories/:categoryId` |
| Menu items | `GET|POST /venues/:id/menu-items` (search, filter, sort, pagination) · `GET|PATCH|DELETE .../:itemId` · `PUT .../:itemId/availability` · `POST .../:itemId/duplicate` |
| Plaques | `GET|POST /venues/:id/plaques` · `GET|PATCH|DELETE .../:plaqueId` (QR URL generated server-side) |
| Members | `GET|POST /venues/:id/members` · `GET|PATCH|DELETE .../:memberId` · `POST .../:memberId/stamps` |
| Feedback | `GET /venues/:id/feedback` · `GET|PATCH|DELETE .../:feedbackId` |
| Orders | `GET /venues/:id/orders` · `GET|PATCH .../:orderId` (validated status transitions) |
| Staff calls | `GET /venues/:id/staff-calls` · `PATCH .../:callId` |
| Analytics | `GET /venues/:id/analytics/summary?period=today\|last7Days\|last30Days` · `/hourly` · `/daily` · `/top-items` |
| Reports (CSV) | `GET /venues/:id/reports/members\|feedback\|analytics` |
| Integrations | `GET /venues/:id/integrations` · `PUT .../integrations/:name` |
| Team | `GET|POST /team` · `PATCH|DELETE /team/:userId` · `POST /team/:userId/resend-invite` |
| Audit | `GET /audit-logs` |

## Security notes

* Passwords: bcrypt (cost 12); constant-ish timing for unknown emails; login rate limited (10 / 15 min / IP).
* Every body/query/params schema is `strict()` → mass assignment of `organizationId`, roles, counters etc. is rejected (422).
* SQL is fully parameterised; sort columns come from whitelists.
* CSV exports neutralise spreadsheet-formula injection.
* Helmet, restricted CORS (`CORS_ORIGINS`), request-id logging with auth headers/cookies redacted.
* Mutating admin actions are written to `audit_logs`.

## Production (Hostinger Node.js)

Deployed at https://apimealora.infinitytechnohub.com (Node 22, Express entry `src/server.js`) with the frontend at
https://mealora.infinitytechnohub.com. Hostinger allows only **one subdomain level** for a website, hence
`apimealora.` rather than `api.mealora.`.

Set these in the Hostinger Node.js environment (never in the repo): `NODE_ENV=production`, `TRUST_PROXY=1`,
`DB_HOST=127.0.0.1`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_POOL_SIZE=5`, `JWT_SECRET`,
`COOKIE_SAME_SITE=lax` (frontend and API share the registrable domain, so the refresh cookie is first-party),
`CORS_ORIGINS=https://mealora.infinitytechnohub.com`, `PUBLIC_APP_URL`, `ADMIN_APP_URL`.

Database: create it in hPanel (it appears in phpMyAdmin), allow your own IP temporarily under Remote MySQL, run
`npm run migrate` and `npm run seed -- --demo-events` locally with `DB_HOST=<srvNNNN.hstgr.io>` (use
`NODE_OPTIONS=--dns-result-order=ipv4first` if the connection comes from IPv6), then **remove the remote rule**.
`SEED_OWNER_EMAIL` / `SEED_OWNER_PASSWORD` choose the demo owner login.

Note: Hostinger's edge (hcdn) may answer 403 to automated clients or after bursts of requests from one IP.
