# AGENTS.md

## Scope and boundaries

This is `pitblu-Christmas`, the four-probe Christmas cooking dashboard. The React/TypeScript frontend renders the turkey and controls; the Node.js backend shares one upstream pitblu-core connection across viewers and owns the SQLite cook history, assignments and alarms. pitblu-core owns physical thermometer registration, Bluetooth and raw telemetry. Do not move cooking state into the gateway or change another repository. Work on the canonical `pitblu-project/pitblu-Christmas` checkout.

Inspect the relevant implementation and nearby tests first. Make the smallest complete change, preserve unrelated work, and retain existing contracts. Use `README.md` for the application overview, `CONFIGURATION.md` for settings and security, and `INSTALL.md` and `TROUBLESHOOTING.md` for deployment or device acceptance. Read `ASSET-LICENSES.md` and `artwork/christmas/README.md` when changing artwork.

## Development and checks

Node.js 22.13 or later is required, including built-in SQLite. CI checks Node.js 22.x and 24.x on Ubuntu. Use the npm lockfile (`npm ci`). To run a local demonstration, build and start the actual server:

```sh
npm ci
npm run build
npm start
```

The default dashboard is `http://127.0.0.1:8788/`; append `?demo=1` for demonstration mode (default gateway `http://127.0.0.1:8080`). Use disposable state (`PITBLU_DB=:memory:` or a temporary path) and synthetic gateway data. Never use a live cook or real thermometer for automated development or CI.

For meaningful behaviour changes and regression fixes, define observable acceptance criteria, write a focused failing test and verify the expected failure where feasible. Implement the smallest fix, then rerun affected checks and broaden coverage according to risk. If physical hardware or subjective visual behaviour prevents test-first, explain why and use appropriate alternative evidence. Do not add artificial tests for documentation-only edits.

Run the relevant checks during work, then the complete applicable suite before requesting review:

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm audit --audit-level=high
npx playwright install chromium
npm run test:browser
```

On Linux CI, Chromium installation uses `--with-deps`. For deployment or packaging changes, run `bash -n` for each `deploy/*.sh`, then `bash deploy/package.sh <new-archive-path>` after building (Git Bash on Windows). Follow `.github/workflows/ci.yml` for the extracted-package smoke test; do not substitute a source-checkout demo for packaged-server validation.

## Behaviour and security

- Keep physical and simulated data distinct. Demo state is browser-local, with a visible DEMO badge. Gateway reconnection reconciles through REST; stale, missing and disconnected readings must not look live. Preserve cooking records, assignment timing and CSV semantics.
- Gateway bearer and dashboard operator credentials stay on the server. Preserve origin pinning, blocked redirects, same-origin write controls and protected session behaviour. `PITBLU_LOCAL_CONTROL=1` is for disposable loopback testing only; `PITBLU_LAN_CONTROL=1` is an explicit private-subnet option, not a default. Never expose credentials, databases, logs, backups, personal data or private addresses in commits or evidence.
- Use `tests/gateway-fixture.mjs` for browser integration. Close all browser clients before closing their fixture server to prevent reconnecting SSE during teardown. Do not relax assertions, timeouts or quality gates to hide failures.

## Visual assets and documentation

Follow existing TypeScript, React, CSS and ESM conventions. Preserve responsive layouts, probe leader attachment, low-performance/static fallback and locally bundled assets. `/?demo=1&visual=1` is the deterministic screenshot scene. Regenerate the turkey GLB and fallback together via `node scripts/generate-turkey.mjs`; use the artwork guide for foliage and app icons. Do not hand-edit generated bundles, commit temporary outputs or remove licence notices. Update affected user documentation with behaviour and console changes. Use plain British English: friendly, not familiar; use the established product branding.

## Delivery

Report exact branch/commit, checks actually run and unresolved gaps. Preserve a clean, scoped diff. Require project-owner authorisation before pushing or opening a PR, merging, changing the release version, tagging, publishing or deploying. Physical Pi acceptance remains separate; automated success is not hardware acceptance.
