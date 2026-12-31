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

- **Install** — clones the project into `app/`, generates all `.env` files (gitignored upstream), starts PostgreSQL/PostGIS + Redis, runs `npm install`, DB migrations and seed data.
- **Start** — ensures Docker services are up, then launches backend + the 3 web apps. Pinokio shows one-click links for each app.
- **Update** — `git pull` + `npm install` + migrations inside `app/`.
- **Reset** — `docker compose down -v` and deletes `app/`.

## Demo accounts (created by seed)

- Admin: `admin@taxilibre.com` / `AdminSecurePass123!`
- Driver: `driver1@taxilibre.com` / `driver123`
- Passenger: `passenger1@taxilibre.com` / `passenger123`

## Notes

- The mobile app (`apps/mobile`, Expo) is not launched by this launcher.
- Third-party keys (Stripe, Google Maps, Firebase, Twilio, SMTP) are optional; the apps run without them for local development.
- The launcher prefers cloning the local checkout at `C:\Users\shams\Desktop\taxilibre` when present (it contains commits not yet pushed to GitHub), and falls back to the GitHub repository otherwise.
