# Champion Data Dashboard

[![CI](https://github.com/evanhayes44/Champion-Data-Dashboard/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/evanhayes44/Champion-Data-Dashboard/actions/workflows/ci.yml)

Desktop app for browsing League of Legends champions, stats, abilities, lore, and skins.

All app code lives in `frontend/` (Electron + Vue desktop client). The app talks directly to Riot's public Data Dragon CDN and has no backend dependency.

## Current Architecture

### Runtime

1. Electron starts a frameless desktop window with a custom title bar and window controls.
2. Vue/Pinia fetches champion version and champion data directly from Riot Data Dragon CDN.
3. Data is cached to disk via Electron IPC (`cache:get`, `cache:set`) for faster relaunch.
4. Champion detail pages load full champion payloads from Data Dragon using the selected version.

## Tech Stack

| Layer | Tech |
|---|---|
| Desktop | Electron 42 |
| Frontend | Vue 3, Pinia, Vue Router, Vite |
| Styling | CSS variables + custom scrollbar + custom title bar |
| Build/Release | electron-builder + GitHub Actions + GitHub Releases |

## Features

- Champion grid with search and role filtering
- Champion detail view with:
  - base stats
  - passive + Q/W/E/R breakdown
  - cost/cooldown/range display
  - lore
  - skin carousel + loading screen preview popup
- Local champion cache persisted in Electron user data
- Custom frameless window controls (minimize/maximize/close)
- App launches maximized by default
- Custom dark scrollbar styling

## Project Structure

```text
frontend/
  electron/
    main.js              # BrowserWindow config, IPC handlers, cache file I/O
    preload.cjs          # Secure context bridge (electronAPI)
  src/
    api.js               # Data Dragon base URL
    stores/champions.js  # Pinia store: fetch, filter, cache logic
    views/
      HomeView.vue
      ChampionDetailView.vue
    components/
      TitleBar.vue
      ChampionCard.vue
    router/index.js
    assets/base.css
    assets/main.css
  build/icon.png         # App icon for all platforms (1024x1024)
  vite.config.js
  package.json
```

## Prerequisites

- Node `^20.19.0 || >=22.12.0`
- npm

## Run the Desktop App (recommended)

```powershell
cd frontend
npm install
npm run electron:dev
```

This is enough to run and use the app.

## Frontend Scripts

| Command | Purpose |
|---|---|
| `npm run electron:dev` | Start Vite + Electron in development |
| `npm run build` | Build Vue app into `dist/` |
| `npm run electron:build` | Build desktop installer/artifacts with electron-builder |
| `npm run lint` | Run oxlint + eslint and fix what they can |
| `npm run lint:check` | Run oxlint + eslint without fixing (used by CI) |
| `npm test` | Run Vitest in watch mode |
| `npm run test:ci` | Run Vitest once (used by CI) |
| `npm run format` | Format frontend source files |

## Packaging and Local Builds

Build a distributable package locally. electron-builder builds for the OS you run it on, so a Windows machine produces the Windows installer only; macOS and Linux builds come from the GitHub workflow.

```powershell
cd frontend
npm install
npm run electron:build
```

Artifacts are generated in:

- `frontend/release/`

## GitHub Release Process (Automated)

Releases are built by `.github/workflows/build.yml`. It runs on:

- a `v*` tag push, which builds and publishes a release
- pull requests that change `build.yml`, `frontend/package.json` or `frontend/package-lock.json`, which build only
- a manual run from the Actions tab, which builds only

Each run has three jobs:

1. **build**: builds the app on Windows, macOS and Linux in parallel and uploads each as a workflow artifact. macOS builds are unsigned and cover both Apple Silicon (arm64) and Intel (x64).
2. **sbom**: generates an SPDX SBOM from `frontend/package-lock.json` (see [Security Notes](#security-notes)).
3. **release**: runs only for tags, after both other jobs succeed. It downloads all artifacts and publishes one GitHub Release with every file.

Release assets are named `champion-data-dashboard-<version>-<os>-<arch>.<ext>`:

| Platform | Files |
|---|---|
| Windows | `.exe` installer |
| macOS | `.dmg` and `.zip` for arm64 and x64 |
| Linux | `.AppImage` |

Each release also includes `.blockmap` files, `latest.yml`, `latest-mac.yml` and `latest-linux.yml` (used by auto-update), and the `.spdx.json` SBOM.

### Release steps

`main` is protected, so the version bump goes through a pull request.

1. In a branch, set `"version"` in `frontend/package.json` to the new version (for example `1.7.2`), open a PR and merge it once checks pass.
2. Update your local `main` and confirm the version before tagging:

   ```powershell
   git switch main
   git pull
   Select-String '"version"' frontend/package.json
   ```

3. Tag that commit with the same version and push the tag:

   ```powershell
   git tag v1.7.2
   git push origin v1.7.2
   ```

The tag must match `package.json`: electron-builder takes the version from `package.json`, not from the tag.

## Troubleshooting

### App stuck on "Loading champions..."

- Confirm internet access to `https://ddragon.leagueoflegends.com`
- Open DevTools and check console for fetch errors

### Window controls not working

- Ensure app is running through Electron (`npm run electron:dev`), not plain Vite in browser
- Confirm `preload.cjs` exposes `window.electronAPI`

### GitHub Action builds but no Release appears

- Confirm workflow file is on default branch before pushing tag
- Confirm tag matches trigger pattern `v*`
- If reusing a tag, delete and recreate the tag before pushing again

### electron-builder icon errors

- The icon is `frontend/build/icon.png` and must be a PNG of at least 512x512; electron-builder converts it for each platform

## Security Notes

- Electron runs with `nodeIntegration: false` and `contextIsolation: true`
- Renderer only gets whitelisted APIs via `preload.cjs`
- No secrets are stored in frontend source
- Each release includes an SPDX SBOM (`champion-data-dashboard.spdx.json`) generated by Syft from `frontend/package-lock.json`. It lists npm production dependencies only, so Electron, a devDependency that ships inside every installer, is not in it: its version is in `frontend/package.json`. Some listed packages, such as Vite (pulled in by vue-router), are build tools rather than code that runs in the app.

## Disclaimer

This project is not affiliated with, endorsed by, or sponsored by Riot Games.
League of Legends and related assets are property of Riot Games, Inc.
Champion data is sourced from the public Data Dragon API.
