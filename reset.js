const path = require('path')

module.exports = {
  run: [
    {
      method: async (req, ondata, kernel) => {
        try {
          await kernel.exec({
            message: "docker compose down -v",
            path: path.resolve(req.cwd, "app")
          }, (e) => {
            ondata(e)
          })
        } catch (e) {}
        return { ok: true }
      }
    },
    {
      method: "fs.rm",
      params: {
        path: "app"
      }
    }
  ]
}
