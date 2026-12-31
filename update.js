module.exports = {
  run: [
    {
      method: "shell.run",
      params: {
        path: "app",
        message: "git pull"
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
      method: "notify",
      params: {
        text: "Update complete"
      }
    }
  ]
}
