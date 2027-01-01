module.exports = {
  daemon: true,
  run: [
    {
      method: "shell.run",
      params: {
        shell: "bash",
        path: "app",
        message: "docker info > /dev/null 2>&1 || { printf \"Error%s\\n\" \": Docker is not running. Start Docker Desktop, then retry Start.\"; exit 1; }; docker compose up -d --wait"
      }
    },
    {
      method: "shell.run",
      params: {
        path: "app",
        message: "npm run backend:dev",
        on: [{
          event: "/port ([0-9]+)/",
          done: true
        }]
      }
    },
    {
      method: "local.set",
      params: {
        api_url: "http://127.0.0.1:{{input.event[1]}}"
      }
    },
    {
      method: "shell.run",
      params: {
        path: "app",
        message: "npm run passenger:web",
        on: [{
          event: "/(http:\\/\\/(localhost|127\\.0\\.0\\.1):[0-9]+)/",
          done: true
        }]
      }
    },
    {
      method: "local.set",
      params: {
        passenger_url: "{{input.event[1]}}"
      }
    },
    {
      method: "shell.run",
      params: {
        path: "app",
        message: "npm run driver:web",
        on: [{
          event: "/(http:\\/\\/(localhost|127\\.0\\.0\\.1):[0-9]+)/",
          done: true
        }]
      }
    },
    {
      method: "local.set",
      params: {
        driver_url: "{{input.event[1]}}"
      }
    },
    {
      method: "shell.run",
      params: {
        path: "app",
        message: "npm run admin:dev",
        on: [{
          event: "/(http:\\/\\/(localhost|127\\.0\\.0\\.1):[0-9]+)/",
          done: true
        }]
      }
    },
    {
      method: "local.set",
      params: {
        admin_url: "{{input.event[1]}}"
      }
    }
  ]
}
