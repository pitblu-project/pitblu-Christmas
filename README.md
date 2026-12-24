# Pitblu Christmas Edition

Pitblu Christmas Edition is a local four-probe turkey dashboard for an existing pitblu-core gateway. It is designed for a kitchen TV and also works in portrait on phones and tablets. The turkey renders in the browser. The Pi serves the dashboard and collects readings using one upstream connection shared by all viewers.

![Pitblu Christmas Edition, demonstration mode at 1920×1080](docs/screenshots/dashboard-1920x1080.png)

## Run locally

Prerequisite: Node.js 22.13 or later. The runtime uses the built-in SQLite driver.

```sh
npm ci
npm run build
npm start
```

Open [Demonstration mode](http://127.0.0.1:8788/?demo=1) or the [hardware dashboard](http://127.0.0.1:8788/). The dashboard initially runs on loopback. Set `PITBLU_LOCAL_CONTROL=1` for a disposable loopback-only development instance with write controls. For a persistent Pi installation and television access, see [INSTALL.md](INSTALL.md).

## Start a Christmas cook

1. Open the gear, unlock operator access if required, then use **Connection → Test connection**.
2. In **Probes**, select slots 01 through 04 in turn. Select the registered thermometer and physical channel for each. Use **Save probes** after editing. Slot 01 is left breast, 02 right breast, 03 left leg and 04 right leg by default.
3. Check the four readings against the physical thermometer. Configure optional targets and enable audio from the Audio tab if wanted.
4. Open **Session → Start Christmas cook**. The timer and graphs follow the same cook on other devices.
5. Select a probe panel for its detailed chart. Use the graph button for all four probes. At the end, open **Session**, export CSV and confirm **End cook**.

Targets drive user-configured alerts. Food safety also depends on temperature duration, heating throughout, and correct probe placement. [Food Standards Agency cooking guidance](https://www.gov.uk/government/publications/cooking-your-food/cooking-your-food)

## Demonstration and screenshots

Use **Settings → Connection → Enable demonstration mode**. The amber DEMO badge stays visible throughout the simulation. Settings let you change the oven rate, remove and reconnect probes, interrupt the gateway, reach a target, and simulate cooling. This mode has separate client-side data.

Use `/?demo=1&visual=1` for the deterministic reference scene with 62.4°C, 63.1°C, 68.6°C, 69.2°C and 02:18:36. It uses the static render from the same turkey mesh so screenshots can be repeated independently of the graphics driver. PNG captures are in [docs/screenshots](docs/screenshots).

## Engineering

- React, TypeScript, CSS and SVG handle the dashboard, charts and overlays. Three.js renders the GLB with its sculpted surface and curved contour cage. The generator and the matching CPU-rendered PNG fallback are in [scripts](scripts).
- The backend connects server-side to `/api/v1/status`, `/api/v1/devices`, device `/probes` and `/battery`, `/api/v1/config` for public timing values, and `/api/v1/events/stream`. The gateway bearer credential is handled on the server. REST establishes and reconciles state after interrupted SSE. A configured polling fallback is available.
- A dedicated SQLite database stores the cook timer, sessions, timestamped probe assignments, observations, gaps and alarms. The gateway's hardware, settings and database are independent.
- The built app serves local assets and can use its offline application shell in a secure context. A lost application connection suppresses temperatures. The shell makes demo mode available offline.

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

Backend and Playwright integration tests use disposable state and a gateway fixture matching the pitblu-core protocol. The device acceptance checks are in [TROUBLESHOOTING.md](TROUBLESHOOTING.md). See [CONFIGURATION.md](CONFIGURATION.md) and [ASSET-LICENSES.md](ASSET-LICENSES.md).
