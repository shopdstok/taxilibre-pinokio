# TaxiLibre — Pinokio Launcher

[![Install with Pinokio](https://badges.pinokio.co/install.svg)](https://pinokio.co/resolve?url=https://github.com/shopdstok/taxilibre-pinokio)

1-click launcher for [TaxiLibre](https://github.com/shopdstok/taxilibre), a ride-hailing platform (Uber/Bolt alternative).

## What it launches

| Service | Port | URL |
|---|---|---|
| Backend API (Express + Socket.io) | 3003 | http://127.0.0.1:3003 |
| Passenger Web (React/Vite) | 5173 | http://localhost:5173 |
| Driver Web (React/Vite) | 3001 | http://localhost:3001 |
| Admin Dashboard (React/Vite) | 5174 | http://localhost:5174 |
| PostgreSQL + PostGIS (Docker) | 5432 | — |
| Redis (Docker) | 6379 | — |

## Requirements

- **Docker Desktop** running (provides PostgreSQL/PostGIS and Redis via `docker compose`)
- Node.js >= 20.19 and npm >= 10.8
- Git

## Actions

- **Install** — clones the project into `app/` (skips cloning if `app/.git` already exists), generates all `.env` files (gitignored upstream), starts PostgreSQL/PostGIS + Redis, runs `npm install`, DB migrations and seed data. Re-running Install is safe: existing database/Redis/JWT secrets are preserved so the persisted Postgres volume keeps matching `.env`.
- **Start** — ensures Docker services are up, then launches the backend + the 3 web apps. Pinokio shows one-click links for each app.
- **Update** — `git pull` + `npm install` + migrations inside `app/`.
- **Reset** — `docker compose down -v` (removes the database volume) and deletes `app/`. Use this if you want a clean re-install or if database credentials get out of sync.

### How the web apps reach the API

Passenger and admin call `http://127.0.0.1:3003/api/v1/...` directly (CORS is configured for both `localhost` and `127.0.0.1` on ports 5173/3001/5174, plus Pinokio's `https://<port>.localhost` proxy origins). The driver app uses a relative `/api/v1` base, so its calls go through the Vite dev-server proxy (`/api` → backend) and avoid any cross-origin issue.

## Troubleshooting

- **Install fails at the Docker step / Start says Docker is not running** — start Docker Desktop and wait until the engine is ready, then retry. The Docker check and the clone step run in Pinokio's bundled Bash (`shell: "bash"`), so the launcher works from the default Windows shell.
- **`password authentication failed for user "taxilibre"` after re-installing** — this happens if `.env` secrets were regenerated against an existing Postgres volume. The current installer preserves secrets on re-install. To recover an old install, either restore the previous `POSTGRES_PASSWORD` in `app/.env`, or run **Reset** (deletes the volume and `app/`) then **Install** again.
- **Port already in use** — the dev servers bind 5173/3001/5174 and the backend 3003; stop any other process using them (or stop a previous TaxiLibre run from Pinokio).
- **Admin login succeeds but no data / 403** — the admin API authorizes accounts with role `admin`; the seeded `admin@taxilibre.com` account works. The backend also accepts an optional `ADMIN_EMAILS` comma-separated allowlist.
- **Rate limit (429) while testing several accounts** — in development the auth limiter is permissive (100 / 5 min); set `AUTH_RATE_LIMIT_MAX` to override. Production keeps the strict default.

## Demo accounts (created by seed)

- Admin: `admin@taxilibre.com` / `AdminSecurePass123!`
- Driver: `driver1@taxilibre.com` / `driver123`
- Passenger: `passenger1@taxilibre.com` / `passenger123`

## Notes

- The mobile app (`apps/mobile`, Expo) is not launched by this launcher.
- Third-party keys (Stripe, Google Maps, Firebase, Twilio, SMTP) are optional; the apps run without them for local development.
- The launcher prefers cloning the local checkout at `C:\Users\shams\Desktop\taxilibre` when present (it contains commits not yet pushed to GitHub), and falls back to the GitHub repository otherwise.
