const path = require('path')
const fs = require('fs')
const crypto = require('crypto')

const rand = () => crypto.randomBytes(24).toString('hex')

module.exports = {
  run: [
    {
      // Docker is required for PostgreSQL/PostGIS and Redis
      method: "shell.run",
      params: {
        message: "docker info > /dev/null 2>&1 || { printf \"Error%s\\n\" \": Docker is not installed or not running. Install Docker Desktop and start it, then retry Install.\"; exit 1; }"
      }
    },
    {
      method: "shell.run",
      params: {
        message: "if [ -d \"/c/Users/shams/Desktop/taxilibre/.git\" ]; then git clone \"C:/Users/shams/Desktop/taxilibre\" app; else git clone https://github.com/shopdstok/taxilibre.git app; fi"
      }
    },
    {
      // Generate .env files (gitignored, so they must be created here)
      method: async (req, ondata, kernel) => {
        const app = path.resolve(req.cwd, "app")
        const pgPassword = rand()
        const redisPassword = rand()
        const jwtSecret = rand()
        const jwtRefreshSecret = rand()
        const origins = "http://localhost:5173,http://localhost:3001,http://localhost:5174"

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

        // database/init.sql requires PostGIS, missing from the stock postgres image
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

        const frontendEnv = [
          "VITE_API_BASE_URL=http://localhost:3003",
          "VITE_API_URL=http://localhost:3003",
          "VITE_SOCKET_URL=http://localhost:3003",
          "VITE_WS_URL=http://localhost:3003",
          "VITE_ENV=development",
          ""
        ].join("\n")

        await fs.promises.writeFile(path.join(app, ".env"), rootEnv)
        await fs.promises.writeFile(path.join(app, "docker-compose.override.yml"), composeOverride)
        await fs.promises.writeFile(path.join(app, "backend", ".env"), backendEnv)
        for (const web of ["passenger-web", "driver-web", "admin-dashboard"]) {
          await fs.promises.writeFile(path.join(app, "apps", web, ".env"), frontendEnv)
        }
        ondata({ raw: "Environment files generated" })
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
