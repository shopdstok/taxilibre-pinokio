module.exports = {
  version: "7.0",
  title: "TaxiLibre",
  description: "1-click launcher for TaxiLibre: passenger web, driver web, admin dashboard and real-time backend (Express + Socket.io, PostgreSQL/PostGIS, Redis).",
  pre: [{
    text: "Docker Desktop (required for PostgreSQL/PostGIS and Redis)",
    href: "https://www.docker.com/products/docker-desktop/"
  }],
  menu: async (kernel, info) => {
    let installing = info.running("install.js")
    let installed = info.exists("app/node_modules")
    let running = info.running("start.js")
    let updating = info.running("update.js")
    let resetting = info.running("reset.js")
    if (installing) {
      return [{
        default: true,
        icon: "fa-solid fa-plug",
        text: "Installing",
        href: "install.js",
      }]
    } else if (installed) {
      if (running) {
        let local = info.local("start.js")
        let items = []
        if (local) {
          if (local.passenger_url) {
            items.push({
              icon: "fa-solid fa-user",
              text: "Passenger Web",
              href: local.passenger_url,
            })
          }
          if (local.driver_url) {
            items.push({
              icon: "fa-solid fa-car",
              text: "Driver Web",
              href: local.driver_url,
            })
          }
          if (local.admin_url) {
            items.push({
              icon: "fa-solid fa-gauge-high",
              text: "Admin Dashboard",
              href: local.admin_url,
            })
          }
        }
        items.push({
          default: true,
          icon: 'fa-solid fa-terminal',
          text: "Terminal",
          href: "start.js",
        })
        return items
      } else if (updating) {
        return [{
          default: true,
          icon: 'fa-solid fa-terminal',
          text: "Updating",
          href: "update.js",
        }]
      } else if (resetting) {
        return [{
          default: true,
          icon: 'fa-solid fa-terminal',
          text: "Resetting",
          href: "reset.js",
        }]
      } else {
        return [{
          icon: "fa-solid fa-power-off",
          text: "Start",
          href: "start.js",
        }, {
          icon: "fa-solid fa-plug",
          text: "Update",
          href: "update.js",
        }, {
          icon: "fa-solid fa-plug",
          text: "Install",
          href: "install.js",
        }, {
          icon: "fa-regular fa-circle-xmark",
          text: "Reset",
          href: "reset.js",
        }]
      }
    } else {
      return [{
        default: true,
        icon: "fa-solid fa-plug",
        text: "Install",
        href: "install.js",
      }]
    }
  }
}
