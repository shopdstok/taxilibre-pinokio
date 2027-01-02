const path = require('path')
const fs = require('fs')
const crypto = require('crypto')

const rand = () => crypto.randomBytes(24).toString('hex')

// Parse a KEY=VALUE dotenv file into a plain object (missing file => {})
const parseEnv = (text) => {
  const out = {}
  if (!text) return out
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const i = line.indexOf('=')
    if (i === -1) continue
    out[line.slice(0, i).trim()] = line.slice(i + 1).trim()
  }
  return out
}

module.exports = {
  run: [
    {
      // Docker is required for PostgreSQL/PostGIS and Redis.
      // Bash syntax (>/dev/null, || { ...; }) requires Pinokio's bundled bash on Windows.
      method: "shell.run",
      params: {
        shell: "bash",
        message: "docker info > /dev/null 2>&1 || { printf \"Error%s\\n\" \": Docker is not installed or not running. Install and start Docker Desktop, then retry Install.\"; exit 1; }"
      }
    },
    {
      // Fetch the app sources idempotently:
      //  - keep an existing app/ clone (use Update to pull new commits)
      //  - prefer the local checkout when present (it may contain unpushed commits)
      //  - otherwise clone from GitHub
      method: "shell.run",
      params: {
        shell: "bash",
        message: [
          "if [ -d app/.git ]; then",
          "  echo 'app/ already cloned - skipping clone (run Update to fetch changes)'",
          "elif [ -d /c/Users/shams/Desktop/taxilibre/.git ]; then",
          "  git clone \"C:/Users/shams/Desktop/taxilibre\" app",
          "else",
          "  git clone https://github.com/shopdstok/taxilibre.git app",
          "fi"
        ]
      }
    },
    {
      // Generate .env files (gitignored upstream, so they must be created here).
      // Existing secrets are preserved on re-install: rotating POSTGRES_PASSWORD
      // would lock the installer out of the persisted Postgres volume, whose role
      // password is only set when the data directory is first initialized.
      method: async (req, ondata) => {
        const root = path.resolve(req.cwd)
        const app = path.join(root, "app")

        const prevRoot = parseEnv(await fs.promises.readFile(path.join(app, ".env"), "utf8").catch(() => ""))
        const prevBackend = parseEnv(await fs.promises.readFile(path.join(app, "backend", ".env"), "utf8").catch(() => ""))

        const pgPassword = prevBackend.DB_PASSWORD || prevRoot.POSTGRES_PASSWORD || rand()
        const redisPassword = prevBackend.REDIS_PASSWORD || prevRoot.REDIS_PASSWORD || rand()
        const jwtSecret = prevBackend.JWT_SECRET || rand()
        const jwtRefreshSecret = prevBackend.JWT_REFRESH_SECRET || rand()

        // All the origins the Vite dev servers can be reached from:
        // localhost + 127.0.0.1 on the fixed ports, plus Pinokio's https://<port>.localhost proxy.
        const canonicalOrigins = [
          "http://localhost:5173", "http://127.0.0.1:5173",
          "http://localhost:3001", "http://127.0.0.1:3001",
          "http://localhost:5174", "http://127.0.0.1:5174",
          "https://5173.localhost", "https://3001.localhost", "https://5174.localhost"
        ]
        const previousOrigins = [prevBackend.CORS_ORIGINS, prevBackend.CORS_ORIGIN, prevRoot.CORS_ORIGINS]
          .filter(Boolean)
          .flatMap((value) => value.split(","))
          .map((value) => value.trim())
          .filter(Boolean)
        const origins = [...new Set([...canonicalOrigins, ...previousOrigins])].join(",")

        const rootEnv = [
          "NODE_ENV=development",
          "POSTGRES_USER=taxilibre",
          `POSTGRES_PASSWORD=${pgPassword}`,
          "POSTGRES_DB=taxilibre",
          "POSTGRES_PORT=5432",
          `REDIS_PASSWORD=${redisPassword}`,
          "REDIS_PORT=6379",
          ""
        ].join("\n")

        // database/init.sql requires PostGIS; the stock postgres image lacks it.
        // (The upstream compose already pins a PostGIS image, this override keeps it explicit.)
        const composeOverride = [
          "services:",
          "  db:",
          "    image: postgis/postgis:15-3.4-alpine",
          ""
        ].join("\n")

        const backendEnv = [
          "NODE_ENV=development",
          "PORT=3003",
          "API_PORT=3003",
          "HOST=0.0.0.0",
          `DATABASE_URL=postgresql://taxilibre:${pgPassword}@127.0.0.1:5432/taxilibre`,
          "DB_HOST=127.0.0.1",
          "DB_PORT=5432",
          "DB_USER=taxilibre",
          `DB_PASSWORD=${pgPassword}`,
          "DB_NAME=taxilibre",
          "REDIS_HOST=127.0.0.1",
          "REDIS_PORT=6379",
          `REDIS_PASSWORD=${redisPassword}`,
          `REDIS_URL=redis://:${redisPassword}@127.0.0.1:6379`,
          `JWT_SECRET=${jwtSecret}`,
          `JWT_REFRESH_SECRET=${jwtRefreshSecret}`,
          "JWT_EXPIRES_IN=1h",
          "JWT_REFRESH_EXPIRES_IN=7d",
          `CORS_ORIGIN=${origins}`,
          `CORS_ORIGINS=${origins}`,
          "FRONTEND_URL=http://localhost:5173",
          "LOG_LEVEL=info",
          ""
        ].join("\n")

        // Passenger and admin clients prefix their calls with /api/v1 themselves,
        // so their base URL is the backend origin only.
        const webEnv = [
          "VITE_API_BASE_URL=http://127.0.0.1:3003",
          "VITE_API_URL=http://127.0.0.1:3003",
          "VITE_SOCKET_URL=http://127.0.0.1:3003",
          "VITE_WS_URL=http://127.0.0.1:3003",
          "VITE_ENV=development",
          // Firebase Auth config (public, safe to commit)
          "VITE_FIREBASE_API_KEY=AIzaSyCxaKUjY7JxOXt1sdF4IjrGo8fFtRuWS3Q",
          "VITE_FIREBASE_AUTH_DOMAIN=taxilibre-a0f78422.firebaseapp.com",
          "VITE_FIREBASE_PROJECT_ID=taxilibre-a0f78422",
          "VITE_FIREBASE_STORAGE_BUCKET=taxilibre-a0f78422.firebasestorage.app",
          "VITE_FIREBASE_MESSAGING_SENDER_ID=369166732726",
          "VITE_FIREBASE_APP_ID=1:369166732726:web:7c152efcf038b809244517",
          ""
        ].join("\n")

        // The driver client appends /auth/... (no /api/v1) to VITE_API_URL and its
        // Vite dev server proxies /api -> the backend. A relative /api/v1 base keeps
        // calls same-origin, which avoids every CORS/host mismatch in dev.
        const driverEnv = [
          "VITE_API_BASE_URL=/api/v1",
          "VITE_API_URL=/api/v1",
          "VITE_SOCKET_URL=http://127.0.0.1:3003",
          "VITE_WS_URL=http://127.0.0.1:3003",
          "VITE_ENV=development",
          // Firebase Auth config (public, safe to commit)
          "VITE_FIREBASE_API_KEY=AIzaSyCxaKUjY7JxOXt1sdF4IjrGo8fFtRuWS3Q",
          "VITE_FIREBASE_AUTH_DOMAIN=taxilibre-a0f78422.firebaseapp.com",
          "VITE_FIREBASE_PROJECT_ID=taxilibre-a0f78422",
          "VITE_FIREBASE_STORAGE_BUCKET=taxilibre-a0f78422.firebasestorage.app",
          "VITE_FIREBASE_MESSAGING_SENDER_ID=369166732726",
          "VITE_FIREBASE_APP_ID=1:369166732726:web:7c152efcf038b809244517",
          ""
        ].join("\n")

        await fs.promises.writeFile(path.join(app, ".env"), rootEnv)
        await fs.promises.writeFile(path.join(app, "docker-compose.override.yml"), composeOverride)
        await fs.promises.writeFile(path.join(app, "backend", ".env"), backendEnv)
        await fs.promises.writeFile(path.join(app, "apps", "passenger-web", ".env"), webEnv)
        await fs.promises.writeFile(path.join(app, "apps", "admin-dashboard", ".env"), webEnv)
        await fs.promises.writeFile(path.join(app, "apps", "driver-web", ".env"), driverEnv)

        const reused = prevBackend.DB_PASSWORD || prevRoot.POSTGRES_PASSWORD
        ondata({ raw: reused ? "Environment files updated (existing secrets preserved)" : "Environment files generated" })
        return { ok: true }
      }
    },
    {
      method: "shell.run",
      params: {
        path: "app",
        message: "docker compose up -d --wait"
      }
    },
    {
      method: "shell.run",
      params: {
        path: "app",
        message: "npm install --no-audit --no-fund"
      }
    },
    {
      method: "shell.run",
      params: {
        path: "app/backend",
        message: "npm run migrate"
      }
    },
    {
      // Firebase Admin SDK is required for /auth/firebase/* routes.
      method: "shell.run",
      params: {
        path: "app/backend",
        message: "npm install firebase-admin --no-audit --no-fund"
      }
    },
    {
      method: "shell.run",
      params: {
        path: "app/backend",
        message: "npm run seed || echo Seed step finished with warnings"
      }
    },
    {
      method: "notify",
      params: {
        text: "TaxiLibre installed. Click Start to launch the backend and web apps."
      }
    }
  ]
}
